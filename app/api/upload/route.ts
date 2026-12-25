export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { imagesBucket } from '@/lib/r2';
import { IMAGES_URL } from '@/lib/images';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX = 8_000_000;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function who() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

/** Members may only write to their own folder. */
export async function POST(req: Request) {
  const { supabase, user } = await who();
  if (!user) return fail('Please sign in again.', 401);
  const bucket = imagesBucket();
  if (!bucket) return fail('Image storage is not connected yet.', 503);
  const file = (await req.formData()).get('file');
  if (!(file instanceof File)) return fail('No file.', 400);
  const ext = TYPES[file.type];
  if (!ext) return fail('Use a JPG, PNG or WebP image.', 400);
  if (file.size > MAX) return fail('That image is over 8 MB.', 400);
  const { data: banned } = await supabase.rpc('is_banned');
  if (banned) return fail('Your account cannot upload photos.', 403);
  const key = `${user.id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await bucket.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type, cacheControl: 'public, max-age=31536000, immutable' } });
  return NextResponse.json({ url: `${IMAGES_URL}/${key}` });
}

export async function DELETE(req: Request) {
  const { supabase, user } = await who();
  if (!user) return fail('Please sign in again.', 401);
  const bucket = imagesBucket();
  if (!bucket) return fail('Image storage is not connected yet.', 503);
  const { url } = (await req.json().catch(() => ({}))) as { url?: string };
  if (!url || !url.startsWith(`${IMAGES_URL}/`)) return NextResponse.json({ ok: true });
  const key = url.slice(IMAGES_URL.length + 1);
  if (key.split('/')[0] !== user.id) {
    const { data: admin } = await supabase.rpc('is_admin');
    if (!admin) return fail('Not allowed.', 403);
  }
  await bucket.delete(key);
  return NextResponse.json({ ok: true });
}
