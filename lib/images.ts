/** All Roomverb photos live in Cloudflare R2 (bucket roomverb-images), served from this address. */
export const IMAGES_URL = (process.env.NEXT_PUBLIC_IMAGES_URL || 'https://images.roomverb.co.uk').replace(/\/$/, '');
