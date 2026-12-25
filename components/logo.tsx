/* eslint-disable @next/next/no-img-element */
const SRC = { dark: ['/logo.png', 600, 167], light: ['/logo-light.png', 600, 167], full: ['/logo-full.png', 900, 303] } as const;

/** The Roomverb logo. `light` has white lettering for dark backgrounds; `full` includes the strapline. */
export function Logo({ tone = 'dark', height = 40 }: { tone?: keyof typeof SRC; height?: number }) {
  const [src, w, h] = SRC[tone];
  return <img src={src} alt="Roomverb" width={Math.round((height * w) / h)} height={height} style={{ height, width: 'auto' }} />;
}
