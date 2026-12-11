import { beforeEach, describe, expect, it, vi } from "vitest";

const fs = vi.hoisted(() => ({ create: vi.fn(), deleteMany: vi.fn(), findFirst: vi.fn() }));
vi.mock("@/lib/blog/db", () => ({ db: { figureSnapshot: fs } }));

import { KEEP_DAYS, lastSnapshot, saveSnapshot } from "@/lib/dune/store";

describe("dune snapshot store", () => {
  beforeEach(() => { vi.clearAllMocks(); vi.spyOn(console, "error").mockImplementation(() => {}); });

  it("saves the row and deletes only this kind's rows older than 30 days", async () => {
    const now = Date.now();
    await saveSnapshot("price", { price: 2.68 });
    expect(fs.create).toHaveBeenCalledWith({ data: { kind: "price", row: { price: 2.68 } } });
    const where = fs.deleteMany.mock.calls[0][0].where;
    expect(where.kind).toBe("price");
    expect(Math.abs(where.createdAt.lt.getTime() - (now - KEEP_DAYS * 86_400_000))).toBeLessThan(5_000);
  });

  it("returns the newest row of the kind", async () => {
    fs.findFirst.mockResolvedValue({ row: { volume: 44e9 } });
    expect(await lastSnapshot("intents")).toEqual({ volume: 44e9 });
    expect(fs.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { kind: "intents" }, orderBy: { createdAt: "desc" } }));
  });

  it("never throws when the database is down", async () => {
    fs.create.mockRejectedValue(new Error("ECONNREFUSED"));
    fs.findFirst.mockRejectedValue(new Error("ECONNREFUSED"));
    await expect(saveSnapshot("intents", {})).resolves.toBeUndefined();
    expect(await lastSnapshot("intents")).toBeNull();
  });
});
