import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { imagesBucket } from '@/lib/r2';

/**
 * Read-only Supabase client for public pages (no cookies, anonymous).
 *
 * Visitors never cost a database call. Every read is stored (worker memory, Cloudflare's edge cache, and R2)
 * and tagged with a "data version". The database is only asked again after someone changes public data
 * (a member or admin saves an advert, which calls /api/revalidate), or after 30 days as a safety net.
 * If the database is slow or down, the last stored copy is served instead.
 */
const FRESH_MS = 30 * 24 * 3600_000;
const STALE_MS = 90 * 24 * 3600_000;
const ORIGIN_TIMEOUT_MS = 7000;
const VERSION_KEY = '_cache/version';
const GENERATION = '2'; // raise this to drop every cached answer on the next deploy

type Entry = { at: number; status: number; headers: [string, string][]; body: string | null };
const mem = new Map<string, Entry>();
const inflight = new Map<string, Promise<Entry | null>>();
const KEEP = ['content-type', 'content-range', 'content-profile'];

let down = 0; // set when the database failed recently
let versionMemo: { v: string; at: number } | null = null;
async function dataVersion(): Promise<string> {
  const now = Date.now();
  if (versionMemo && now - versionMemo.at < 15_000) return versionMemo.v;
  let v = versionMemo?.v || '0';
  try {
    const b = imagesBucket();
    const o = b ? await b.get(VERSION_KEY) : null;
    if (o) v = (await o.text()).trim() || '0';
  } catch {}
  versionMemo = { v, at: now };
  return v;
}
export function forgetVersion() { versionMemo = null; mem.clear(); }

function edgeCache(): Cache | null {
  try { return (globalThis as any).caches?.default ?? null; } catch { return null; }
}
async function hash(s: string) {
  const b = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
}
const toResponse = (e: Entry) => new Response(e.body, { status: e.status, headers: e.headers });

async function fetchOrigin(req: Request): Promise<Entry | null> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ORIGIN_TIMEOUT_MS);
  try {
    const res = await fetch(req, { signal: ctl.signal });
    if (res.status >= 500) return null;
    const body = req.method === 'HEAD' ? null : await res.text();
    return { at: Date.now(), status: res.status, headers: KEEP.flatMap((k) => (res.headers.get(k) ? [[k, res.headers.get(k)!] as [string, string]] : [])), body };
  } catch { return null; } finally { clearTimeout(t); }
}

async function cachedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const req = new Request(input, init);
  if ((req.method !== 'GET' && req.method !== 'HEAD') || !req.url.includes('/rest/v1/')) return fetch(req);

  // No shared store means no way to know when data changed, so don't cache.
  if (!imagesBucket()) return fetch(input, { ...init, cache: 'no-store' });

  const version = await dataVersion();
  const key = `${version}/${GENERATION}-${await hash(`${req.method}|${req.url}|${req.headers.get('accept-profile') || ''}|${req.headers.get('prefer') || ''}|${req.headers.get('accept') || ''}`)}`;
  const now = Date.now();

  // 1. this worker's memory
  const m = mem.get(key);
  if (m && now - m.at < FRESH_MS) return toResponse(m);

  // 2. Cloudflare's edge cache
  const cache = edgeCache();
  const cacheReq = new Request(`https://cache.roomverb.internal/${key}`);
  if (cache) {
    try {
      const hit = await cache.match(cacheReq);
      if (hit) { const e = (await hit.json()) as Entry; if (now - e.at < FRESH_MS) { mem.set(key, e); return toResponse(e); } }
    } catch {}
  }

  // 3. R2 (shared by every location, so the database is asked once per change worldwide)
  const bucket = imagesBucket();
  const r2Key = `_cache/${key}.json`;
  let stale: Entry | null = m || null;
  if (bucket) {
    try {
      const o = await bucket.get(r2Key);
      if (o) {
        const e = JSON.parse(await o.text()) as Entry;
        if (now - e.at < FRESH_MS) {
          mem.set(key, e);
          if (cache) { try { await cache.put(cacheReq, new Response(JSON.stringify(e), { headers: { 'Cache-Control': 'public, max-age=2592000' } })); } catch {} }
          return toResponse(e);
        }
        stale = e;
      }
    } catch {}
  }

  // 4. the database (one request shared by everyone waiting on the same query)
  if (Date.now() < down) {
    if (stale && now - stale.at < STALE_MS) return toResponse(stale);
    return new Response(JSON.stringify({ message: 'temporarily unavailable' }), { status: 503, headers: { 'content-type': 'application/json' } });
  }
  let p = inflight.get(key);
  if (!p) { p = fetchOrigin(req).finally(() => inflight.delete(key)); inflight.set(key, p); }
  const fresh = await p;
  if (fresh) {
    mem.set(key, fresh);
    if (mem.size > 600) mem.delete(mem.keys().next().value as string);
    const json = JSON.stringify(fresh);
    if (bucket) { try { await bucket.put(r2Key, json, { httpMetadata: { contentType: 'application/json' } }); } catch {} }
    if (cache) { try { await cache.put(cacheReq, new Response(json, { headers: { 'Cache-Control': 'public, max-age=2592000' } })); } catch {} }
    return toResponse(fresh);
  }
  if (stale && now - stale.at < STALE_MS) return toResponse(stale); // database slow or down: last stored copy
  down = Date.now() + 30_000; // don't pile more requests onto a struggling database
  return new Response(JSON.stringify({ message: 'temporarily unavailable' }), { status: 503, headers: { 'content-type': 'application/json' } });
}

let client: SupabaseClient<any, 'roomverb', any> | null = null;
export function createPublicClient(): SupabaseClient<any, 'roomverb', any> {
  if (!client) {
    client = createClient<any, 'roomverb', any>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      db: { schema: 'roomverb' },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: cachedFetch as typeof fetch },
    });
  }
  return client;
}
