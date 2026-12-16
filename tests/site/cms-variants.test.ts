// The site writes the names of a CMS photo's smaller copies (src/lib/media/cms-image.ts) and the CMS makes them on request
// (src/cms/lib/media-variants.ts); the two may not import each other, so this checks every name the site writes is one the CMS serves.
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/cms/lib/bucket", () => ({ getMediaObject: vi.fn(), headMedia: vi.fn(), putMedia: vi.fn() }));

const { cmsSrcSet, CMS_VARIANT_WIDTHS } = await import("@/lib/media/cms-image");
const { parseVariant, variantKeys, VARIANT_WIDTHS } = await import("@/cms/lib/media-variants");

describe("CMS photo variants", () => {
  it("site and CMS make the same widths", () => {
    expect([...CMS_VARIANT_WIDTHS]).toEqual([...VARIANT_WIDTHS]);
  });

  it("every srcset entry but the photo itself is a variant the CMS serves, cut from that photo", () => {
    for (const src of ["/cms/057a03260c1eb493.webp", "/cms/review/abc-123.webp"]) {
      const urls = cmsSrcSet(src)!.split(", ").map((e) => e.split(" ")[0]);
      expect(urls.at(-1)).toBe(src);
      for (const u of urls.slice(0, -1)) expect(parseVariant(u.slice(1))?.source).toBe(src.slice(1));
      expect(variantKeys(src.slice(1)).map((k) => `/${k}`)).toEqual(urls.slice(0, -1));
    }
  });

  it("offers only the copies narrower than the photo, the photo at its own width", () => {
    expect(cmsSrcSet("/cms/a.webp", 957)).toBe("/cms/a.w640.webp 640w, /cms/a.webp 957w");
    expect(cmsSrcSet("/cms/a.webp", 1400)).toBe("/cms/a.w640.webp 640w, /cms/a.w1280.webp 1280w, /cms/a.webp 1400w");
    expect(cmsSrcSet("/cms/a.webp", 600)).toBeUndefined();
  });

  it("no srcset for anything that is not a CMS photo", () => {
    for (const src of [null, "", "/cms/abc.png", "/cms/abc.svg", "/cms/abc.w640.webp", "/v3/deeper/x.webp", "https://x.test/cms/a.webp", "/cms/abc.mp4"]) {
      expect(cmsSrcSet(src)).toBeUndefined();
    }
  });

  it("the CMS refuses widths it does not make and keys that are not variants", () => {
    expect(parseVariant("cms/abc.w641.webp")).toBeNull();
    expect(parseVariant("cms/abc.webp")).toBeNull();
    expect(parseVariant("cms/abc.w640.png")).toBeNull();
    expect(variantKeys("cms/abc.mp4")).toEqual([]);
  });
});
