import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// The Foundation hero art board (2026-12-10): rounds live outside the repo in NEARGIT's 03_design/foundation-art/<round>/ (directions.json,
// made by Claude; ratings.json, written by this board). Web copies of the options are in public/foundation-art/<short round>/.
// Local only, like /blog-heroes: the files are on this Mac, so the page and its API refuse in production.
export const DIR = path.join(process.cwd(), "..", "03_design", "foundation-art");
export const LOCAL = process.env.NODE_ENV !== "production";

export type Verdict = "good" | "maybe" | "bad";
// by: who made it ("claude+nb3" = Claude's line plate, rendered by Nano Banana 3, r02 on). ar: the frame, 4:3 beside the H1 or 16:9 for the whole top
// "mark+nb3" (r03 on) = built around the official NEAR mark, extruded in 3D from its SVG, rendered by Nano Banana 3 (its render is <id>-plate.webp)
// "nb3+mark" (r06 on) = made by Nano Banana 3, then its redrawn mark painted out and the exact official mark composited on from a three.js render (tools/mark-composite.cjs)
export type Opt = { id: string; by: "claude" | "nb3" | "claude+nb3" | "mark+nb3" | "nb3+mark"; ar?: "4:3" | "16:9"; v?: number; w?: number }; // v: the re-roll shown (2 = <id>-v02.png)
// bridge (r03 on): a new concept joining the website's flat vector style and the filmic glass style (Lawrence, 2026-12-11); the board tags it
export type Direction = { id: string; name: string; idea: string; refs: string[]; bridge?: boolean; options: Opt[] };
// mock (r03 on): each option also has <id>-page.webp, a screenshot of the real /near-foundation top at 1440 with the option placed in it; the board opens on those
export type Round = { round: string; made: string; slot: string; brief: string; set: string; mock?: boolean; directions: Direction[] };
export type OptRating = { verdict: Verdict | null; note: string; updated: string };
// reroll (r04 on, Lawrence 2026-12-11): the direction is dropped and replaced by a totally new concept in the next round
export type DirState = "keep" | "kill" | "reroll";
export type DirRating = { state: DirState | null; note: string; updated: string };
// "Send to Claude" (r04 on, Lawrence 2026-12-11): the board writes <round>/run.json; a Claude session watching for it (tools/watch-run.cjs)
// sets running, makes the next round from ratings.json, then sets ready with the new round's name. One request at a time, newest round only.
export type RunState = "idle" | "requested" | "running" | "ready" | "failed";
export type Run = { state: RunState; requestedAt?: string; startedAt?: string; finishedAt?: string; message?: string; nextRound?: string };
export type Ratings = { options: Record<string, OptRating>; directions: Record<string, DirRating>; round: { note: string; updated: string } };

export const EMPTY: Ratings = { options: {}, directions: {}, round: { note: "", updated: "" } };
export const roundOk = (r: string) => /^r\d{2}-[a-z0-9-]+$/.test(r);
export const short = (r: string) => r.slice(0, 3); // r01-vector-lines -> r01 (the public folder)

export async function rounds(): Promise<string[]> {
  const names = await readdir(DIR).catch(() => [] as string[]);
  // only rounds with options (r07-animated-hero is a build folder, not a round of options)
  const has = await Promise.all(names.filter(roundOk).map(async (n) => ((await readFile(path.join(DIR, n, "directions.json")).catch(() => null)) ? n : null)));
  return has.filter((n): n is string => !!n).sort();
}
export async function round(r: string): Promise<Round | null> {
  if (!roundOk(r)) return null;
  const t = await readFile(path.join(DIR, r, "directions.json"), "utf8").catch(() => null);
  return t ? (JSON.parse(t) as Round) : null;
}
// no file yet is an empty board; a file that won't parse throws, so a save never overwrites what it couldn't read
export async function ratings(r: string): Promise<Ratings> {
  const t = await readFile(path.join(DIR, r, "ratings.json"), "utf8").catch((e) => { if (e.code === "ENOENT") return null; throw e; });
  return t ? { ...EMPTY, ...(JSON.parse(t) as Ratings) } : structuredClone(EMPTY);
}
export async function saveRatings(r: string, data: Ratings) {
  const file = path.join(DIR, r, "ratings.json");
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2) + "\n");
  await rename(tmp, file);
}
// saves run one at a time (read, change, write)
const g = globalThis as { __fartQueue?: Promise<unknown> };
export const serial = <T,>(fn: () => Promise<T>) => { const run = (g.__fartQueue ?? Promise.resolve()).then(fn, fn); g.__fartQueue = run.catch(() => {}); return run; };
export async function runOf(r: string): Promise<Run> {
  const t = await readFile(path.join(DIR, r, "run.json"), "utf8").catch(() => null);
  try { return t ? (JSON.parse(t) as Run) : { state: "idle" }; } catch { return { state: "failed", message: "run.json could not be read." }; }
}
// tools/watch-run.cjs writes watching.json every 10 s while a Claude session is watching; older than 30 s means nobody is
export async function watching(): Promise<boolean> {
  const t = await readFile(path.join(DIR, "watching.json"), "utf8").catch(() => null);
  try { return !!t && Date.now() - Date.parse(JSON.parse(t).at) < 30000; } catch { return false; }
}
// what was sent is kept as it was at that moment (ratings-sent-<time>.json), so later clicks never change the brief a run works from
export async function snapshot(r: string, data: Ratings, at: string) {
  await writeFile(path.join(DIR, r, `ratings-sent-${at.replace(/[:.]/g, "-")}.json`), JSON.stringify(data, null, 2) + "\n");
}
export async function saveRun(r: string, run: Run) {
  const file = path.join(DIR, r, "run.json"), tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, JSON.stringify(run, null, 2) + "\n");
  await rename(tmp, file);
}
