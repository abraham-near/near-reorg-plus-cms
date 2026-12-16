// A CMS photo's srcset (Dec 15, 2026). Library photos are WebPs of at most 2000 px a side served from /cms/<hash>.webp; the CMS also serves each
// 640 and 1280 px wide (/cms/<hash>.w640.webp, .w1280.webp), made on their first request (src/cms/lib/media-variants.ts, which the site may
// not import: tests/site/cms-variants.test.ts checks the two agree). A card a third of the page wide then loads a fifth of the bytes.
// Anything else (a static file, a video poster, an SVG, a GIF, a URL elsewhere) gets no srcset and loads as before.
export const CMS_VARIANT_WIDTHS = [640, 1280] as const

const PHOTO = /^\/cms\/[0-9a-f]{16}\.webp$/   // a library photo only (the CMS makes copies of nothing else)

/** The srcset for a CMS photo, or undefined for anything else. `width`: the photo's own, when known (the Media table): only the copies narrower
    than it are offered, the photo at its width; unknown, the photo counts as 2000w (its widest possible). */
export function cmsSrcSet(src: string | null | undefined, width?: number | null): string | undefined {
  if (!src || !PHOTO.test(src)) return undefined;
  const base = src.slice(0, -".webp".length), own = width && width > 0 ? Math.min(width, 2000) : 2000;
  const copies = CMS_VARIANT_WIDTHS.filter((w) => w < own);
  return copies.length ? [...copies.map((w) => `${base}.w${w}.webp ${w}w`), `${src} ${own}w`].join(", ") : undefined;
}

/** sizes for the site's usual frames: a grid card (a third of the page, a half on tablets, the width on phones), a column, the full width */
export const SIZES = {
  card: "(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 34vw",
  half: "(max-width: 860px) 100vw, 50vw",
  column: "(max-width: 860px) 100vw, 860px",
  full: "100vw",
} as const;

/** srcSet + sizes props for an <img>, empty for anything that is not a CMS photo */
export const cmsImg = (src: string | null | undefined, sizes: string): { srcSet?: string; sizes?: string } => {
  const srcSet = cmsSrcSet(src);
  return srcSet ? { srcSet, sizes } : {};
};
