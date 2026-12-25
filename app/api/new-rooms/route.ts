export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { liveRooms } from '@/lib/data';
import { filterRooms } from '@/lib/search';

/** How many rooms matching a saved search were posted since it was last opened. Answered from the cached snapshot. */
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const since = Date.parse(params.since || '');
  const all = await liveRooms();
  if (!all || !since) return NextResponse.json({ count: 0 });
  const found = await filterRooms(all.filter((r) => Date.parse(r.created_at) > since), params);
  return NextResponse.json({ count: found.length });
}
