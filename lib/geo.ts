export type Poly = [number, number][];
/** "lat,lng;lat,lng;..." from the address bar, up to 60 points. A shape drawn out to sea is trimmed to the edges of the UK. */
export function parsePoly(raw: string): Poly | null {
  if (!raw) return null;
  const pts: Poly = [];
  for (const part of raw.split(';').slice(0, 60)) {
    const [a, b] = part.split(',').map(Number);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    pts.push([Math.min(61, Math.max(49, a)), Math.min(2.5, Math.max(-9, b))]);
  }
  return pts.length >= 3 ? pts : null;
}
export const formatPoly = (poly: Poly) => poly.map(([a, b]) => `${a.toFixed(4)},${b.toFixed(4)}`).join(';');
export function pointInPoly(lat: number, lng: number, poly: Poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > lng !== yj > lng && lat < ((xj - xi) * (lng - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
