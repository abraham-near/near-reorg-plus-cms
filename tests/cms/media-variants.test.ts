// A library photo's smaller copy is made from the photo on its first request and kept beside it (src/cms/lib/media-variants.ts).
import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const store = new Map<string, Buffer>();
vi.mock("@/cms/lib/bucket", () => ({
  headMedia: vi.fn(async (k: string) => (store.has(k) ? store.get(k)!.length : null)),
  getMediaObject: vi.fn(async (k: string) => store.get(k)!),
  putMedia: vi.fn(async (k: string, b: Buffer) => { store.set(k, b); }),
}));
const { ensureVariant } = await import("@/cms/lib/media-variants");
const bucket = await import("@/cms/lib/bucket");

const photo = (w: number, h: number) => sharp({ create: { width: w, height: h, channels: 3, background: "#4a7" } }).webp().toBuffer();

describe("ensureVariant", () => {
  beforeEach(() => { store.clear(); vi.clearAllMocks(); });

  it("cuts the copy at its width from the photo and keeps it", async () => {
    store.set("cms/abc.webp", await photo(2000, 1125));
    expect(await ensureVariant("cms/abc.w640.webp", "cms/abc.webp", 640)).toBe(true);
    const meta = await sharp(store.get("cms/abc.w640.webp")!).metadata();
    expect([meta.width, meta.height, meta.format]).toEqual([640, 360, "webp"]);
  });

  it("never makes a copy wider than the photo", async () => {
    store.set("cms/small.webp", await photo(957, 479));
    await ensureVariant("cms/small.w1280.webp", "cms/small.webp", 1280);
    expect((await sharp(store.get("cms/small.w1280.webp")!).metadata()).width).toBe(957);
  });

  it("makes a copy once", async () => {
    store.set("cms/abc.webp", await photo(1400, 700));
    await ensureVariant("cms/abc.w640.webp", "cms/abc.webp", 640);
    await ensureVariant("cms/abc.w640.webp", "cms/abc.webp", 640);
    expect(bucket.putMedia).toHaveBeenCalledTimes(1);
  });

  it("is false when the photo is not there", async () => {
    expect(await ensureVariant("cms/none.w640.webp", "cms/none.webp", 640)).toBe(false);
    expect(bucket.putMedia).not.toHaveBeenCalled();
  });
});
