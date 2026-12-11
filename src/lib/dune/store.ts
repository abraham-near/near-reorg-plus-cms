import "server-only";
// The Dune reads' history (prisma FigureSnapshot): every good read's raw row is saved, rows older than KEEP_DAYS are deleted on the next save,
// and the latest row is the fallback when Dune fails, even after a restart. Saving only on a good read means an outage longer than KEEP_DAYS
// still keeps the last row. A database error is logged and never breaks a page: the figures then fall back to lib/figures.ts's snapshot.
import { db } from "@/lib/blog/db";

// "chains-traded": the most chains with volume ever read, { chains: n }, saved only when it grows. (The old "chains" rows counted every chain
// the table lists, traded or not, and are no longer read.)
export type SnapshotKind = "intents" | "price" | "chains-traded";
export const KEEP_DAYS = 30;

/** saves a good read and deletes this kind's rows older than KEEP_DAYS */
export async function saveSnapshot(kind: SnapshotKind, row: object): Promise<void> {
  try {
    await db.figureSnapshot.create({ data: { kind, row } });
    await db.figureSnapshot.deleteMany({ where: { kind, createdAt: { lt: new Date(Date.now() - KEEP_DAYS * 86_400_000) } } });
  } catch (e) {
    console.error(`[dune] save ${kind}: ${e instanceof Error ? e.message : e}`);
  }
}

/** the latest saved row of this kind, or null (none, or the database is unreachable) */
export async function lastSnapshot<T>(kind: SnapshotKind): Promise<T | null> {
  try {
    const s = await db.figureSnapshot.findFirst({ where: { kind }, orderBy: { createdAt: "desc" }, select: { row: true } });
    return (s?.row as T | undefined) ?? null;
  } catch (e) {
    console.error(`[dune] read ${kind}: ${e instanceof Error ? e.message : e}`);
    return null;
  }
}
