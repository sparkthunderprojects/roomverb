# Roomverb

Rooms to rent and flatshares for the UK. Next.js on Cloudflare Pages, Supabase (schema `roomverb`), photos in Cloudflare R2.

## How it stays light on Supabase
Public pages read two cached snapshots (live rooms, live "room wanted" ads). They are held in worker memory,
Cloudflare's edge cache and R2, and only re-read after an advert changes. Search and filtering run in the worker.

## Cloudflare Pages
- Build command: `npx @cloudflare/next-on-pages@1`
- Output directory: `.vercel/output/static`
- Compatibility flag: `nodejs_compat`
- R2 binding `IMAGES` → bucket `roomverb-images`, with public domain `images.roomverb.co.uk`

## Supabase
Run `supabase/migrations/*.sql`, then expose the `roomverb` schema to the API.
Add `https://roomverb.co.uk/**` to the auth redirect URLs.

To make yourself an admin: `insert into roomverb.admins (id) values ('<your user id>');`

## Local
`npm install && npm run dev`
