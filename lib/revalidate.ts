/** Tell the site that public data changed, so public pages re-read the database once. Fire and forget. */
export function bumpPublicData() {
  try { void fetch('/api/revalidate', { method: 'POST', keepalive: true }); } catch {}
}
