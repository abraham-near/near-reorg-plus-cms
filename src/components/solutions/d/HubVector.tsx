// Solutions D, the hub as a drawing (Dec 14 2026, D505): the iso hub plate (iso-hub-v03.webp) redrawn as vectors in the site's iso hand (Solutions B's
// kit: white tops, light grey sides, ink hairlines, green glass), laid exactly over the plate so each piece of the render can turn into its drawing on
// scroll (PlateHub.tsx). In two layers: the floor (orbits, spokes, marks), drawn over the render from the start, and the pieces (the 12 stations and the
// centre), each its own group, shown when its piece turns. Every drawn line has pathLength 1, so it can draw itself on.
// Measured on the plate (2752 × 1536): the floor's centre, its three orbits, the 12 stations' centres and widths, and each piece's box on the render. The plate is close to 2:1 iso but its
// floor reads 7.4% rounder, so the drawing is kit iso scaled 1.074 tall: one group, every station square to its own axes.
// Decorative: the headline and the sections below carry the meaning.
import { P, C30, at, box, coin, f, faces, floorArc, line, wire, type B6 } from "../b/kit";
import type { ReactNode } from "react";
import { Slab } from "../b/parts";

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
const MEASURED: [number, number, number, Kind, Box4][] = [
  [1555, 590, 262, "lab", [1420, 445, 1700, 675]], [1805, 495, 165, "slab", [1725, 415, 1900, 540]], [1745, 665, 92, "cube", [1695, 610, 1795, 700]],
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

/** a glass box: its back edges dashed, see-through faces (`g`: green glass, else clear) and front edges */
function Glass({ b, g, grid, children }: { b: B6; g?: boolean; grid?: boolean; children?: ReactNode }) {
  const bx = box(...b), fc = faces(bx), { x0, x1, y0, y1, z0, z1 } = bx;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, mz = (z0 + z1) / 2;
  return (
    <g className={`sd-gl${g ? " sd-gl--g" : ""}`}>
      <path className="sd-gl__h" d={line(P(x0, y0, z1), P(x0, y0, z0), P(x1, y0, z0)) + line(P(x0, y0, z0), P(x0, y1, z0))} />
      {children}
      <polygon className="sd-gl__l" points={fc.left} /><polygon className="sd-gl__r" points={fc.right} /><polygon className="sd-gl__t" points={fc.top} />
      {grid && <path className="sd-gl__g" d={line(P(mx, y1, z0), P(mx, y1, z1), P(mx, y0, z1)) + line(P(x1, my, z0), P(x1, my, z1), P(x0, my, z1))
        + line(P(x0, y1, mz), P(x1, y1, mz), P(x1, y0, mz))} pathLength={1} />}
      <path className="sd-gl__e" d={wire(bx)} pathLength={1} />
    </g>
  );
}
const S = ({ b, tone }: { b: B6; tone?: "w" | "g" | "lit" }) => <Slab b={b} tone={tone} cls="sd-sl" />;

/** what stands on a station's base: plain blocks and glass, one green piece at most (about half the stations green), after the plate's */
function Piece({ kind, x, y, w, z }: { kind: Kind; x: number; y: number; w: number; z: number }) {
  const q = w / 100;   // the base is 100 q wide
  switch (kind) {
    case "lab": return <>
      <S b={at(x - 10 * q, y - 14 * q, 28 * q, 28 * q, z, 22 * q)} /><S b={at(x - 10 * q, y - 14 * q, 18 * q, 18 * q, z + 22 * q, 14 * q)} />
      {/* its antennas stand on the top block */}
      <path className="sd-ant" d={line(P(x - 15 * q, y - 19 * q, z + 36 * q), P(x - 15 * q, y - 19 * q, z + 62 * q)) + line(P(x - 6 * q, y - 10 * q, z + 36 * q), P(x - 6 * q, y - 10 * q, z + 52 * q))} />
      <S b={at(x + 18 * q, y - 22 * q, 18 * q, 18 * q, z, 12 * q)} /><S b={at(x - 22 * q, y + 18 * q, 20 * q, 20 * q, z, 9 * q)} />
      <Glass b={at(x + 24 * q, y + 4 * q, 12 * q, 12 * q, z, 12 * q)} g /><Glass b={at(x + 2 * q, y + 30 * q, 11 * q, 11 * q, z, 11 * q)} />
    </>;
    case "slab": return <Glass b={at(x, y, 64 * q, 64 * q, z, 30 * q)} g grid />;
    case "cube": return <Glass b={at(x, y, 50 * q, 50 * q, z, 50 * q)} />;
    case "gcube": return <Glass b={at(x, y, 50 * q, 50 * q, z, 50 * q)} g />;
    case "stack": return <Glass b={at(x, y, 52 * q, 52 * q, z, 40 * q)} grid />;
    case "cluster": return <>
      {/* three cubes, apart: one green and tall at the back, two clear */}
      {([[-24, -24, 38, true], [24, -8, 22, false], [-8, 24, 22, false]] as const).map(([dx, dy, h, g], i) => <Glass key={i} b={at(x + dx * q, y + dy * q, 24 * q, 24 * q, z, h * q)} g={g} />)}
    </>;
    case "frame": return <><S b={at(x, y, 30 * q, 30 * q, z, 8 * q)} tone="lit" /><Glass b={at(x, y, 56 * q, 56 * q, z, 46 * q)} grid /></>;
    case "pane": return <Glass b={at(x, y, 56 * q, 56 * q, z, 28 * q)} g />;
    case "cubes": return <>{[[-18, -18], [18, -18], [-18, 18], [18, 18]].map(([dx, dy], i) => <Glass key={i} b={at(x + dx * q, y + dy * q, 24 * q, 24 * q, z, 24 * q)} g={i === 2} grid={i === 1} />)}</>;
    case "step": return <><S b={at(x, y, 66 * q, 66 * q, z, 14 * q)} /><Glass b={at(x, y, 30 * q, 30 * q, z + 14 * q, 36 * q)} /></>;
    case "vault": return <>
      <S b={at(x, y, 70 * q, 70 * q, z, 12 * q)} />
      <Glass b={at(x, y, 46 * q, 46 * q, z + 12 * q, 46 * q)} g><S b={at(x, y, 22 * q, 22 * q, z + 12 * q, 26 * q)} /></Glass>
    </>;
    case "tower": return <>
      <S b={at(x, y, 72 * q, 72 * q, z, 12 * q)} />
      <Glass b={at(x, y, 48 * q, 48 * q, z + 12 * q, 50 * q)} g />
    </>;
  }
}

function Station({ s }: { s: (typeof STATIONS)[number] }) {
  const hz = s.w * (s.kind === "cube" || s.kind === "gcube" ? 0.2 : 0.14);
  return (
    <g className="sd-pc" data-i={s.i}>
      <S b={at(s.x, s.y, s.w, s.w, 0, hz)} />
      <Piece kind={s.kind} x={s.x} y={s.y} w={s.w} z={hz} />
    </g>
  );
}

/** a cylinder's side, open at the top: its outline is the two uprights and the front arc (closed, its top chord would cross the glass) */
const open = (side: string) => side.replace(/Z$/, "");
/** the centre: two white plinths, the green glass disc (see-through: the inner plinth's rim shows through it) and the chip on it, its pins running out across the glass */
function Core() {
  const c1 = coin(0, 0, 0, 176, 20), c2 = coin(0, 0, 20, 148, 26), d = coin(0, 0, 46, 129, 52), top = 98;
  const pins = [-24, -8, 8, 24].flatMap((o) => [line(P(36, o, top), P(92, o, top)), line(P(o, 36, top), P(o, 92, top)), line(P(-36, o, top), P(-80, o, top)), line(P(o, -36, top), P(o, -80, top))]).join("");
  return (
    <g className="sd-pc sd-core" data-i={CORE.i}>
      <path className="sd-cy" d={c1.side} /><path className="sd-cy__o" d={open(c1.side)} pathLength={1} /><ellipse className="sd-cy__t" cx={f(c1.cx)} cy={f(c1.cy)} rx={f(c1.rx)} ry={f(c1.ry)} pathLength={1} />
      <path className="sd-cy" d={c2.side} /><path className="sd-cy__o" d={open(c2.side)} pathLength={1} /><ellipse className="sd-cy__t" cx={f(c2.cx)} cy={f(c2.cy)} rx={f(c2.rx)} ry={f(c2.ry)} pathLength={1} />
      <path className="sd-disc" d={d.side} /><path className="sd-cy__o" d={open(d.side)} pathLength={1} /><ellipse className="sd-disc__t" cx={f(d.cx)} cy={f(d.cy)} rx={f(d.rx)} ry={f(d.ry)} pathLength={1} />
      <ellipse className="sd-disc__rim" cx={f(d.cx)} cy={f(d.cy)} rx={f(d.rx * 0.9)} ry={f(d.ry * 0.9)} pathLength={1} />
      <path className="sd-pin" d={pins} pathLength={1} />
      <S b={at(0, 0, 72, 72, top, 9)} tone="lit" />
    </g>
  );
}

/** the floor, in the plate's own px: the four orbits, the spokes (each from the centre's orbit to its station's base), the dashed arcs and the marks.
 *  Lines that draw on have pathLength 1 (the dashed arcs fade: their dashes are their look) */
export function Floor() {
  // an orbit as two halves from its back point (the top, on screen), so it draws itself both ways round, starting where it can be seen
  const BACK = -0.75 * Math.PI;
  const ring = (r: number, cls: string) => <>{[1, -1].map((d) => <path key={d} className={`sd-draw ${cls}`} d={floorArc(r, BACK, BACK + d * Math.PI, 0, 72).d} pathLength={1} />)}</>;
  const dash = [[RINGS.inner + 62, 2.0, 2.6], [RINGS.inner + 70, 0.85, 1.4], [RINGS.outer - 40, -1.35, -0.6]].map(([r, a0, a1]) => floorArc(r, a0, a1, 0, 36).d).join("");
  // a spoke stops where it meets its station's square base
  const spoke = (s: (typeof STATIONS)[number]) => {
    const c = Math.cos(s.a), n = Math.sin(s.a), back = s.w / 2 / Math.max(Math.abs(c), Math.abs(n));
    return line(P(RINGS.core * c, RINGS.core * n), P(s.x - c * back, s.y - n * back));
  };
  const ticks = [Math.PI * 0.75, -Math.PI * 0.25].map((a) => {
    const [x, y] = P(RINGS.outer * Math.cos(a), RINGS.outer * Math.sin(a));
    return `M${f(x - 46)},${f(y)}h92`;
  }).join("");
  const [px, py] = P(-RINGS.inner * 0.92, -RINGS.inner * 0.92);
  return (
    <g className="sd-vec sd-floor" transform={T}>
      {ring(RINGS.far, "sd-ring sd-ring--far")}
      {ring(RINGS.outer, "sd-ring")}
      {ring(RINGS.inner, "sd-ring")}
      {ring(RINGS.core, "sd-ring sd-ring--core")}
      <path className="sd-dash sd-fade" d={dash} />
      <path className="sd-tick sd-fade" d={ticks + `M${f(px - 14)},${f(py)}h28M${f(px)},${f(py - 14)}v28`} />
      {TURN.slice(1).map((s) => <path key={s.i} className="sd-draw sd-spoke" d={spoke(s as (typeof STATIONS)[number])} pathLength={1} />)}
    </g>
  );
}

/** the pieces, back to front: the stations behind the centre, the centre, the ones in front; then the signals */
export function Pieces() {
  return (
    <g className="sd-vec sd-pieces" transform={T}>
      {STATIONS.filter((s) => s.x + s.y < 0).map((s) => <Station key={s.i} s={s} />)}
      <Core />
      {STATIONS.filter((s) => s.x + s.y >= 0).map((s) => <Station key={s.i} s={s} />)}
      <g className="sd-sigs">{STATIONS.map((s) => <circle key={s.i} r="7" cx="0" cy="0" />)}</g>
    </g>
  );
}
