// Solutions D, the hub as a model (Dec 15 2026, D505 v08): every solid of the hub, in the kit's world units (2:1 iso, x right-down, y left-down, z up),
// read by both pictures of it, so they can't disagree: the line drawing (HubVector.tsx) and the 3D scene the plate is rendered from (Plate3D.tsx).
// Lawrence, on the AI plate: "some of the elements are ai slop looking, I want all our objects to have crisp clean edges to feel precise and geometric",
// and "lay out the scene using code ... integrate a near icon inside the cylinder ... then a precise image to image render". So the plate is now made
// from this model, and the drawing lies on it exactly by construction.
// Where the hub sits on the plate (2752 × 1536) and its proportions still come from the first plate (measured Dec 14): its floor reads 7.4% taller than
// 2:1 iso, so everything is kit iso scaled 1.074 tall (T); the 3D camera is a true isometric one, its frame stretched the same 1.074.
// The lab and the step were measured off that plate in its px (Dec 15, v07) and are turned into world boxes here, so they keep their shapes.
// Pure data: no React, no DOM.
import { C30, at, type B6 } from "../b/kit";

export const PLATE = { w: 2752, h: 1536 };
/** the floor's centre on the plate, and how much taller than 2:1 iso the plate's floor reads */
export const HUB = { cx: 2057, cy: 840, k: 1.074 };
/** plate px → floor (world) units: the inverse of kit P at z = 0 under the group's scale */
const floor = (X: number, Y: number): [number, number] => {
  const u = (X - HUB.cx) / C30, v = (2 * (Y - HUB.cy)) / HUB.k;
  return [(u + v) / 2, (v - u) / 2];
};
/** a floor radius whose ellipse on the plate spans `rx` px either side of the centre */
const rOf = (rx: number) => rx / (Math.SQRT2 * C30);
export const RINGS = { core: rOf(257), inner: rOf(412), outer: rOf(676), far: rOf(930) };

type Kind = "lab" | "slab" | "cube" | "gcube" | "stack" | "cluster" | "frame" | "pane" | "cubes" | "step" | "vault" | "tower";
type Box4 = [number, number, number, number];
/** [plate x, plate y, plate width of the base, what stands on it, the piece's box on the render (x0, y0, x1, y1, with its shadow)] */
/** v09 (Dec 15, Lawrence: "move this one somewhere where it works compositionally and won't interfere with the text"): the lab, measured at the front
 *  left (1555, 590) beside the copy, moved to the back, the top of the outer orbit (2090, 422): its spoke runs up between the slab and the stack, and
 *  it is the piece farthest from the copy at every width. The view is orthographic, so a move on the floor moves its picture by the same px. */
export const LAB_MOVE: [number, number] = [535, -168];
/** v09: the lab rebuilt as a plain station like the others (a square base, a two-step block, a green and a clear glass cube); false: as first measured */
export const LAB_SIMPLE = true;
const MEASURED: [number, number, number, Kind, Box4][] = [
  [1555 + LAB_MOVE[0], 590 + LAB_MOVE[1], LAB_SIMPLE ? 190 : 262, "lab", [1420 + LAB_MOVE[0], 445 + LAB_MOVE[1], 1700 + LAB_MOVE[0], 675 + LAB_MOVE[1]]], [1805, 495, 165, "slab", [1725, 415, 1900, 540]], [1745, 665, 92, "cube", [1695, 610, 1795, 700]],
  [2178, 590, 156, "stack", [2095, 505, 2262, 640]], [2520, 550, 270, "cluster", [2380, 410, 2660, 635]], [1638, 840, 135, "frame", [1565, 745, 1712, 880]],
  [2475, 840, 132, "pane", [2405, 755, 2548, 880]], [1768, 1025, 186, "cubes", [1670, 925, 1865, 1090]], [2058, 1100, 134, "step", [1987, 1010, 2132, 1150]],
  [2364, 1020, 128, "gcube", [2293, 940, 2436, 1070]], [1573, 1180, 296, "vault", [1420, 995, 1728, 1262]], [2594, 1110, 292, "tower", [2440, 925, 2752, 1200]],
];
/** a soft hole over a piece of the render: an ellipse round its box, big enough to take the corners and the shadow */
const holeOf = ([x0, y0, x1, y1]: Box4) => ({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, rx: (x1 - x0) * 0.7, ry: (y1 - y0) * 0.72 });
export const STATIONS = MEASURED.map(([X, Y, W, kind, bb], i) => {
  const [x, y] = floor(X, Y);
  return { i, x, y, w: W / (2 * C30), kind, r: Math.hypot(x, y), a: Math.atan2(y, x), hole: holeOf(bb) };
}).sort((a, b) => a.x + a.y - (b.x + b.y));   // back to front
/** the centre, as a piece: its index after the stations, and its hole (the disc and the plinth) */
export const CORE = { i: MEASURED.length, r: 0, a: 0, hole: holeOf([1835, 630, 2280, 985]) };
/** every piece, in the order the turn takes them: the centre, then out from it, round each orbit */
export const TURN = [CORE, ...[...STATIONS].sort((a, b) => Math.round(a.r / 120) - Math.round(b.r / 120) || a.a - b.a)];
export const T = `translate(${HUB.cx} ${HUB.cy}) scale(1 ${HUB.k})`;
/** where a station's spoke (and its signal) ends, on the floor: at its square base, or for the step (square to the viewer), at its glass pane's top */
export function spokeEnd(s: (typeof STATIONS)[number], th = 0): [number, number] {
  const [x, y] = turned(s.x, s.y, th);
  // the step keeps its end on its pane, carried with it (the stations ride their orbits but stay square to the grid)
  if (s.kind === "step") { const [ex, ey] = floor(2058, 1018.5); return [x + ex - s.x, y + ey - s.y]; }
  const a = s.a + th, c = Math.cos(a), n = Math.sin(a), back = s.w / 2 / Math.max(Math.abs(c), Math.abs(n));
  return [x - c * back, y - n * back];
}
/** v10 (Dec 15, Lawrence: "rotate the vector lines around the center while we scroll down"): a floor point turned by th about the centre. The
 *  hub turns like a carousel: each station rides its orbit and stays square to the iso grid; the orbits, being circles, stay where they are. */
export const turned = (x: number, y: number, th: number): [number, number] => {
  const c = Math.cos(th), n = Math.sin(th);
  return [x * c - y * n, x * n + y * c];
};

/* ── the solids ── */
export type V3 = [number, number, number];
/** w: white, lit: the paler white of a chip, clear: clear glass, green: green glass */
export type Mat = "w" | "lit" | "clear" | "green";
/** a box square to the floor's axes (B6: x0, y0, w, d, z0, h); glass may hold others (drawn inside it) and carry a grid of lines on its faces */
export type BoxS = { t: "box"; b: B6; mat: Mat; grid?: boolean; inner?: BoxS[] };
/** a box turned on the floor: its centre, its width along (cos rot, sin rot), its depth across it */
export type RBox = { t: "rbox"; c: [number, number]; w: number; d: number; z0: number; h: number; rot: number; mat: Mat };
/** an upright cylinder standing on (x, y, z) */
export type Cyl = { t: "cyl"; c: V3; r: number; h: number; mat: Mat };
/** a thin rod (an antenna) from a to b */
export type Rod = { t: "rod"; a: V3; b: V3; r: number };
/** a tube arching from a to b, lifting h at its middle (kit `arc`) */
export type Arch = { t: "arch"; a: V3; b: V3; h: number; r: number };
/** the NEAR mark (public/brand/icon.svg, unchanged), lying flat: its top face's centre, its scale (world units per icon unit) and its thickness */
export type Logo = { t: "logo"; c: V3; s: number; h: number };
export type Solid = BoxS | RBox | Cyl | Rod | Arch | Logo;

/** the official NEAR mark (public/brand/icon.svg, viewBox 0 0 639 639): never redrawn, only placed */
export const NEAR_N = "m457.61,144c-13,0-25.07,6.74-31.88,17.82l-73.37,108.93c-2.39,3.59-1.42,8.43,2.17,10.82,2.91,1.94,6.76,1.7,9.41-.58l72.22-62.64c1.2-1.08,3.05-.97,4.13.23.49.55.75,1.26.75,1.99v196.12c0,1.62-1.31,2.92-2.93,2.92-.87,0-1.69-.38-2.24-1.05L217.56,157.24c-7.11-8.39-17.55-13.23-28.54-13.24h-7.63c-20.65,0-37.39,16.74-37.39,37.39v276.22c0,20.65,16.74,37.39,37.39,37.39,13,0,25.07-6.74,31.88-17.82l73.37-108.93c2.39-3.59,1.42-8.43-2.17-10.82-2.91-1.94-6.76-1.7-9.41.58l-72.22,62.64c-1.2,1.08-3.05.97-4.13-.23-.49-.55-.75-1.26-.74-1.99v-196.17c0-1.62,1.31-2.92,2.93-2.92.86,0,1.69.38,2.24,1.05l218.28,261.37c7.11,8.39,17.55,13.23,28.54,13.24h7.63c20.65.01,37.4-16.72,37.42-37.37V181.39c0-20.65-16.74-37.39-37.39-37.39Z";
export const NEAR_N_BOX = 639;

/** a point on the plate at height z, back to the floor's (x, y) */
const floorZ = (X: number, Y: number, z: number): [number, number] => {
  const u = (X - HUB.cx) / C30, v = 2 * ((Y - HUB.cy) / HUB.k + z);
  return [(u + v) / 2, (v - u) / 2];
};
/** a block measured on the first plate (its top face's left, front and right corners, its height, in plate px) standing at z0, as a world box */
const iso = (L: [number, number], F: [number, number], R: [number, number], h: number, z0: number, mat: Mat = "w"): BoxS => {
  const [x1, y1] = floorZ(F[0], F[1] + h, z0), wx = (F[0] - L[0]) / C30, wy = (R[0] - F[0]) / C30;
  return { t: "box", b: [x1 - wx, y1 - wy, wx, wy, z0, h / HUB.k], mat };
};
const top = (b: BoxS) => b.b[4] + b.b[5];
/** a rod measured on the first plate: its foot (X, Yfoot) standing at z, up to Ytop */
const rodAt = (X: number, Yf: number, Yt: number, z: number): Rod => {
  const [x, y] = floorZ(X, Yf, z);
  return { t: "rod", a: [x, y, z], b: [x, y, z + (Yf - Yt) / HUB.k], r: 1.3 };
};

/** the lab: its base, the two-tier block and the cube on it, the long block (three antennas on it) and its bridge, the centre block, a small block,
 *  a green and a clear glass cube, and the arch */
/** a solid moved along the floor by (dx, dy) world units */
function moved(s: Solid, dx: number, dy: number): Solid {
  const m3 = (p: V3): V3 => [p[0] + dx, p[1] + dy, p[2]];
  switch (s.t) {
    case "box": return { ...s, b: [s.b[0] + dx, s.b[1] + dy, s.b[2], s.b[3], s.b[4], s.b[5]], inner: s.inner?.map((b) => moved(b, dx, dy) as BoxS) };
    case "rbox": return { ...s, c: [s.c[0] + dx, s.c[1] + dy] };
    case "cyl": case "logo": return { ...s, c: m3(s.c) };
    case "rod": case "arch": return { ...s, a: m3(s.a), b: m3(s.b) };
  }
}
/** the lab, where it now stands: measured on the first plate at the front left, then moved by LAB_MOVE (plate px on the floor) */
function lab(): Solid[] {
  const u = LAB_MOVE[0] / C30, v = (2 * LAB_MOVE[1]) / HUB.k, dx = (u + v) / 2, dy = (v - u) / 2;
  return labAsMeasured().map((s) => moved(s, dx, dy));
}
function labAsMeasured(): Solid[] {
  const base = iso([1423, 566], [1555, 639], [1692, 562], 28, 0), zb = top(base);
  const tier = iso([1519, 488.5], [1556.5, 509], [1596, 486.5], 25, zb);
  const long = iso([1457, 541], [1482, 552], [1500, 540.5], 26.5, zb), zl = top(long);
  const [ax, ay] = floorZ(1508.8, 590, zb), [bx, by] = floorZ(1596.3, 598.8, zb);
  return [
    base, tier, iso([1532.5, 458.5], [1557, 470.5], [1582, 457.5], 26, top(tier)),
    iso([1475, 529.5], [1500, 540.5], [1540, 520], 14, zl - 14 / HUB.k), long,
    rodAt(1457.5, 541, 504, zl), rodAt(1487.5, 537, 487.5, zl), rodAt(1505.8, 527.5, 506.7, zl),
    iso([1545.5, 534], [1561, 542.5], [1586.5, 525.5], 22, zb), iso([1601, 556], [1617.5, 565], [1631.5, 558], 19, zb),
    iso([1627.5, 540], [1643.3, 548.7], [1657.5, 540], 16.3, zb, "green"),
    { t: "arch", a: [ax, ay, zb], b: [bx, by, zb], h: 35, r: 1.8 } as Solid,
    iso([1541.8, 589.5], [1560, 600], [1573.8, 588.8], 18.8, zb, "clear"),
  ];
}

/** the step, square to the viewer (turned 45°): a wide low base, a narrower tier, a small block, and behind it a green glass pane */
const R45 = -Math.PI / 4, H = Math.SQRT1_2;
/** a turned block measured on the first plate: its front face from x0 to x1, its top from the back edge yb to the front edge yf, down to yz, at z0 */
const front = (x0: number, x1: number, yb: number, yf: number, yz: number, z0: number, mat: Mat = "w"): RBox => {
  const [mx, my] = floorZ((x0 + x1) / 2, yz, z0), d = (yf - yb) / (HUB.k * H);
  return { t: "rbox", c: [mx - (d / 2) * H, my - (d / 2) * H], w: (x1 - x0) / (C30 * Math.SQRT2), d, z0, h: (yz - yf) / HUB.k, rot: R45, mat };
};
function step(): Solid[] {
  const base = front(1992, 2125, 1036, 1118, 1143, 0), tier = front(2014, 2103, 1041, 1096, 1103, base.h), z2 = base.h + tier.h;
  const block = front(2032, 2085, 1050, 1066, 1083, z2);
  const bx = block.c[0] - (block.d / 2) * H, by = block.c[1] - (block.d / 2) * H, pd = 3;   // the middle of the block's back face, on the tier
  const zTop = (bx + by) / 2 - (1018.5 - HUB.cy) / HUB.k;
  const pane: RBox = { t: "rbox", c: [bx - (pd / 2) * H, by - (pd / 2) * H], w: 52 / (C30 * Math.SQRT2), d: pd, z0: z2, h: zTop - z2, rot: R45, mat: "green" };
  return [base, tier, pane, block];
}

/** what stands on each station's base: plain blocks and glass, after the first plate */
function piece(kind: Kind, x: number, y: number, w: number, z: number): Solid[] {
  const q = w / 100, B = (b: B6, mat: Mat = "w", grid?: boolean, inner?: BoxS[]): BoxS => ({ t: "box", b, mat, grid, inner });
  switch (kind) {
    // v09 (Lawrence: "lets simplify this to resemble the others more"): a square base like the others, a two-step white block at the back and a green
    // and a clear glass cube at the scale of the cluster's
    case "lab": return LAB_SIMPLE
      ? [B(at(x - 14 * q, y - 14 * q, 40 * q, 40 * q, z, 16 * q)), B(at(x - 14 * q, y - 14 * q, 26 * q, 26 * q, z + 16 * q, 24 * q)),
         B(at(x + 28 * q, y - 2 * q, 24 * q, 24 * q, z, 24 * q), "green"), B(at(x - 2 * q, y + 28 * q, 24 * q, 24 * q, z, 24 * q), "clear")]
      : lab();
    case "step": return step();
    case "slab": return [B(at(x, y, 64 * q, 64 * q, z, 30 * q), "green", true)];
    case "cube": return [B(at(x, y, 50 * q, 50 * q, z, 50 * q), "clear")];
    case "gcube": return [B(at(x, y, 50 * q, 50 * q, z, 50 * q), "green")];
    case "stack": return [B(at(x, y, 52 * q, 52 * q, z, 40 * q), "clear", true)];
    case "cluster": return ([[-24, -24, 38, true], [24, -8, 22, false], [-8, 24, 22, false]] as const)
      .map(([dx, dy, h, g]) => B(at(x + dx * q, y + dy * q, 24 * q, 24 * q, z, h * q), g ? "green" : "clear"));
    case "frame": return [B(at(x, y, 30 * q, 30 * q, z, 8 * q), "lit"), B(at(x, y, 56 * q, 56 * q, z, 46 * q), "clear", true)];
    case "pane": return [B(at(x, y, 56 * q, 56 * q, z, 28 * q), "green")];
    case "cubes": return [[-18, -18], [18, -18], [-18, 18], [18, 18]].map(([dx, dy], i) => B(at(x + dx * q, y + dy * q, 24 * q, 24 * q, z, 24 * q), i === 2 ? "green" : "clear", i === 1));
    case "vault": return [B(at(x, y, 70 * q, 70 * q, z, 12 * q)), B(at(x, y, 46 * q, 46 * q, z + 12 * q, 46 * q), "green", false, [B(at(x, y, 22 * q, 22 * q, z + 12 * q, 26 * q))])];
    case "tower": return [B(at(x, y, 72 * q, 72 * q, z, 12 * q)), B(at(x, y, 48 * q, 48 * q, z + 12 * q, 50 * q), "green")];
  }
}
/** a station's solids: its square base (not the lab's or the step's, which have their own), then what stands on it */
export function stationSolids(s: (typeof STATIONS)[number]): Solid[] {
  const hz = s.w * (s.kind === "cube" || s.kind === "gcube" ? 0.2 : 0.14);
  const base: Solid[] = (s.kind === "lab" && !LAB_SIMPLE) || s.kind === "step" ? [] : [{ t: "box", b: at(s.x, s.y, s.w, s.w, 0, hz), mat: "w" }];
  return [...base, ...piece(s.kind, s.x, s.y, s.w, hz)];
}
/** the centre: two white plinths and the green glass disc, the NEAR mark lying inside it */
export const CORE_SOLIDS: Solid[] = [
  { t: "cyl", c: [0, 0, 0], r: 176, h: 20, mat: "w" },
  { t: "cyl", c: [0, 0, 20], r: 148, h: 26, mat: "w" },
  { t: "cyl", c: [0, 0, 46], r: 129, h: 52, mat: "green" },
  { t: "logo", c: [0, 0, 80], s: 0.4, h: 9 },
];
/** every piece back to front, as the drawing stacks them: the stations behind the centre, the centre, the ones in front */
export const PIECES: { i: number; kind?: Kind; solids: Solid[] }[] = [
  ...STATIONS.filter((s) => s.x + s.y < 0).map((s) => ({ i: s.i, kind: s.kind, solids: stationSolids(s) })),
  { i: CORE.i, solids: CORE_SOLIDS },
  ...STATIONS.filter((s) => s.x + s.y >= 0).map((s) => ({ i: s.i, kind: s.kind, solids: stationSolids(s) })),
];
