import 'server-only'
import sharp from 'sharp'
import { deleteMedia, getMediaObject, headMedia, putMedia } from '@/cms/lib/bucket'

// Smaller copies of a library photo for the site's srcset (Dec 15, 2026): /cms/<hash>.w640.webp and .w1280.webp beside the served
// /cms/<hash>.webp (at most 2000 px a side, lib/media.ts IMAGE_MAX_SIDE). Made on the first request for one (app/(cms)/cms/[...path]),
// from the served file, and kept in the bucket beside it: nothing to backfill, and a photo no page shows small never gets copies. Deleted
// with their photo (components/media/service.ts). The site writes the same names (src/lib/media/cms-image.ts; the two may not import each
// other); tests/site/cms-variants.test.ts checks they agree.
export const VARIANT_WIDTHS = [640, 1280] as const

// only the library's photos (cms/<16 hex>.webp): never a review screenshot (cms/review/…) or anything else under cms/
const VARIANT = /^(cms\/[0-9a-f]{16})\.w(\d+)\.webp$/

/** The photo a variant key is cut from, and its width; null for any other key (an original, a video, a width we do not make). */
export function parseVariant(key: string): { source: string; width: number } | null {
  const m = VARIANT.exec(key)
  if (!m) return null
  const width = Number(m[2])
  return (VARIANT_WIDTHS as readonly number[]).includes(width) ? { source: `${m[1]}.webp`, width } : null
}

/** A photo's variant keys (to delete with it); none for a file that is not a WebP photo of ours. */
export const variantKeys = (key: string): string[] =>
  /^cms\/[0-9a-f]{16}\.webp$/.test(key) ? VARIANT_WIDTHS.map((w) => key.replace(/\.webp$/, `.w${w}.webp`)) : []

const MAX_PIXELS = 40_000_000

/** Makes the variant if it is not in the bucket yet. False when its photo is not there either (the route answers 404). */
export async function ensureVariant(key: string, source: string, width: number): Promise<boolean> {
  if ((await headMedia(key)) !== null) return true
  if ((await headMedia(source)) === null) return false
  const buf = await getMediaObject(source)
  // never wider than the photo (a narrow photo's "w1280" is the photo re-encoded); an animated WebP keeps its frames
  const out = await sharp(buf, { failOn: 'none', limitInputPixels: MAX_PIXELS, animated: true })
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 80, effort: 4, smartSubsample: true })
    .toBuffer()
  await putMedia(key, out, 'image/webp')
  // the photo deleted while its copy was being made (components/media/service.ts): the copy goes too, never outliving its photo
  if ((await headMedia(source)) === null) { await deleteMedia(key); return false }
  return true
}
