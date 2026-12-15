// Solutions D, the hub as a drawing (Dec 14 2026, D505): the hub in the site's iso hand (Solutions B's kit: white tops, light grey sides, ink
// hairlines, green glass), laid exactly over the plate so each piece of the render can turn into its drawing on scroll (PlateHub.tsx). In two layers:
// the floor (orbits, spokes, marks), drawn over the render from the start, and the pieces (the 12 stations and the centre), each its own group,
// shown when its piece turns. Every drawn line has pathLength 1, so it can draw itself on.
// v08 (Dec 15): the pieces are drawn from the hub's model (hubModel.ts), the same solids the plate is rendered from (Plate3D.tsx), so the drawing
// lies on the render exactly. (v07, drawn on the AI plate: _archive/near-reorg-plus-cms/src/components/solutions/d/2026-12-15-HubVector-v07.tsx)
// Decorative: the headline and the sections below carry the meaning.
import { C30, P, arc, box, coin, f, faces, floorArc, line, pts, wire, type V } from "../b/kit";
import { Slab } from "../b/parts";
import { CORE, CORE_SOLIDS, NEAR_N, NEAR_N_BOX, PIECES, RINGS, STATIONS, T, TURN, spokeEnd, type BoxS, type RBox, type Solid } from "./hubModel";

export { CORE, HUB, PLATE, RINGS, STATIONS, T, TURN, spokeEnd, turned } from "./hubModel";

/** a glass box: its back edges dashed, see-through faces (green or clear), whatever it holds, a grid of lines if it has one, and its front edges */
function Glass({ s }: { s: BoxS }) {
  const bx = box(...s.b), fc = faces(bx), { x0, x1, y0, y1, z0, z1 } = bx;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, mz = (z0 + z1) / 2;
  return (
    <g className={`sd-gl${s.mat === "green" ? " sd-gl--g" : ""}`}>
      <path className="sd-gl__h" d={line(P(x0, y0, z1), P(x0, y0, z0), P(x1, y0, z0)) + line(P(x0, y0, z0), P(x0, y1, z0))} />
      {s.inner?.map((b, i) => <Slab key={i} b={b.b} tone="w" cls="sd-sl" />)}
      <polygon className="sd-gl__l" points={fc.left} /><polygon className="sd-gl__r" points={fc.right} /><polygon className="sd-gl__t" points={fc.top} />
      {s.grid && <path className="sd-gl__g" d={line(P(mx, y1, z0), P(mx, y1, z1), P(mx, y0, z1)) + line(P(x1, my, z0), P(x1, my, z1), P(x0, my, z1))
        + line(P(x0, y1, mz), P(x1, y1, mz), P(x1, y0, mz))} pathLength={1} />}
      <path className="sd-gl__e" d={wire(bx)} pathLength={1} />
    </g>
  );
}

/** a turned box: its top and the side faces that face the viewer, each outlined (white, or green glass) */
function Turned({ s }: { s: RBox }) {
  const c = Math.cos(s.rot), n = Math.sin(s.rot), hw = s.w / 2, hd = s.d / 2;
  const at = (a: number, b: number, z: number): V => P(s.c[0] + a * c - b * n, s.c[1] + a * n + b * c, z);
  const z0 = s.z0, z1 = s.z0 + s.h;
  const ring: [number, number][] = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
  const topQ = ring.map(([a, b]) => at(a, b, z1));
  // a side faces the viewer when its outward normal points down the screen (towards +x +y)
  const sides = ring.map((p, i) => [p, ring[(i + 1) % 4]] as const).filter(([p, q]) => {
    const ma = (p[0] + q[0]) / 2, mb = (p[1] + q[1]) / 2, nx = ma * c - mb * n, ny = ma * n + mb * c;
    return nx + ny > 1e-6;
  }).map(([p, q]) => [at(p[0], p[1], z1), at(q[0], q[1], z1), at(q[0], q[1], z0), at(p[0], p[1], z0)]);
  const edge = line(...topQ, topQ[0]) + sides.map((q) => line(q[1], q[2], q[3], q[0])).join("");
  if (s.mat === "green") return (
    <g className="sd-gl sd-gl--g">{sides.map((q, i) => <polygon key={i} className="sd-gl__l" points={pts(...q)} />)}<polygon className="sd-gl__t" points={pts(...topQ)} /><path className="sd-gl__e" d={edge} pathLength={1} /></g>
  );
  return (
    <g className="sl sl--w sd-sl">
      <g className="d-f">{sides.map((q, i) => <polygon key={i} className="sl__r" points={pts(...q)} />)}<polygon className="sl__t" points={pts(...topQ)} /></g>
      <path className="sl__e d-e" d={edge} pathLength={1} />
    </g>
  );
}

/** a cylinder's side, open at the top: its outline is the two uprights and the front arc (closed, its top chord would cross the glass) */
const open = (side: string) => side.replace(/Z$/, "");

/** one solid, drawn */
function Draw({ s }: { s: Solid }) {
  switch (s.t) {
    case "box": return s.mat === "w" || s.mat === "lit" ? <Slab b={s.b} tone={s.mat} cls="sd-sl" /> : <Glass s={s} />;
    case "rbox": return <Turned s={s} />;
    case "cyl": {
      const c = coin(s.c[0], s.c[1], s.c[2], s.r, s.h), g = s.mat === "green";
      // the glass's side as a band, closed along the top's front arc rather than across its middle: closed across the middle, the top's front half
      // was filled twice and a light/dark seam ran across the disc (critic, v11)
      const band = `${open(c.side)}A${f(c.rx)},${f(c.ry)} 0 0 1 ${f(c.cx - c.rx)},${f(c.cy)}Z`;
      return <>
        {/* under the see-through glass, paper: the plinths' edges behind it don't show through (Lawrence, v11: "not show through the glass") */}
        {g && <><path className="sd-disc__u" d={band} /><ellipse className="sd-disc__u" cx={f(c.cx)} cy={f(c.cy)} rx={f(c.rx)} ry={f(c.ry)} /></>}
        <path className={g ? "sd-disc" : "sd-cy"} d={g ? band : c.side} /><path className="sd-cy__o" d={open(c.side)} pathLength={1} />
        <ellipse className={g ? "sd-disc__t" : "sd-cy__t"} cx={f(c.cx)} cy={f(c.cy)} rx={f(c.rx)} ry={f(c.ry)} pathLength={1} />
        {g && <ellipse className="sd-disc__rim" cx={f(c.cx)} cy={f(c.cy)} rx={f(c.rx * 0.9)} ry={f(c.ry * 0.9)} pathLength={1} />}
      </>;
    }
    case "rod": return <path className="sd-ant" d={line(P(...s.a), P(...s.b))} />;
    case "arch": return <path className="sd-ant" d={arc(s.a, s.b, s.h, 24).d} />;
    case "logo": {
      // lying flat: the mark's x along the floor's (1, -1) (straight across the screen), its y along (1, 1) (down the screen)
      const [x, y] = P(...s.c), h = NEAR_N_BOX / 2;
      return <path className="sd-logo" d={NEAR_N} pathLength={1}
        transform={`translate(${f(x)} ${f(y)}) scale(${(Math.SQRT2 * C30 * s.s).toFixed(5)} ${(Math.SQRT1_2 * s.s).toFixed(5)}) translate(${-h} ${-h})`} />;
    }
  }
}

/** the floor's lines that turn with the hub (v10), at a turn of th: the dashed arcs, the ticks and the mark, and each spoke (TURN's order, from the
 *  centre's orbit to its station's base). The orbits are circles, so they never change. */
export function floorPaths(th = 0) {
  const dash = [[RINGS.inner + 62, 2.0, 2.6], [RINGS.inner + 70, 0.85, 1.4], [RINGS.outer - 40, -1.35, -0.6]].map(([r, a0, a1]) => floorArc(r, a0 + th, a1 + th, 0, 36).d).join("");
  const ticks = [Math.PI * 0.75, -Math.PI * 0.25].map((a) => {
    const [x, y] = P(RINGS.outer * Math.cos(a + th), RINGS.outer * Math.sin(a + th));
    return `M${f(x - 46)},${f(y)}h92`;
  }).join("");
  // the mark between the inner and outer orbits, in the quiet sector between the cluster's and the pane's spokes (v09: the lab's new spoke ran past
  // its old place at the back, critic)
  const MA = -0.375 * Math.PI + th, MR = RINGS.inner * 0.92 * Math.SQRT2;
  const [px, py] = P(MR * Math.cos(MA), MR * Math.sin(MA));
  // a spoke stops where it meets its station's square base
  const spokes = TURN.slice(1).map((st) => {
    const [ex, ey] = spokeEnd(st as (typeof STATIONS)[number], th), L = Math.hypot(ex, ey);
    return line(P((RINGS.core * ex) / L, (RINGS.core * ey) / L), P(ex, ey));
  });
  return { dash, marks: ticks + `M${f(px - 14)},${f(py)}h28M${f(px)},${f(py - 14)}v28`, spokes };
}

/** the floor, in the plate's own px: the four orbits, the spokes (each from the centre's orbit to its station's base), the dashed arcs and the marks.
 *  Lines that draw on have pathLength 1 (the dashed arcs fade: their dashes are their look) */
export function Floor() {
  // an orbit as two halves from its back point (the top, on screen), so it draws itself both ways round, starting where it can be seen
  const BACK = -0.75 * Math.PI;
  const ring = (r: number, cls: string) => <>{[1, -1].map((d) => <path key={d} className={`sd-draw ${cls}`} d={floorArc(r, BACK, BACK + d * Math.PI, 0, 72).d} pathLength={1} />)}</>;
  const fp = floorPaths();
  return (
    <g className="sd-vec sd-floor" transform={T}>
      {ring(RINGS.far, "sd-ring sd-ring--far")}
      {ring(RINGS.outer, "sd-ring")}
      {ring(RINGS.inner, "sd-ring")}
      {ring(RINGS.core, "sd-ring sd-ring--core")}
      <path className="sd-dash sd-fade" d={fp.dash} />
      <path className="sd-tick sd-fade" d={fp.marks} />
      {TURN.slice(1).map((s, k) => <path key={s.i} className="sd-draw sd-spoke" d={fp.spokes[k]} pathLength={1} />)}
    </g>
  );
}

/** the centre's outline (its plinths and the glass disc, side and top), solid black, in the hub's own px (inside T): a mask that keeps the floor's
 *  lines and the signals from showing through the glass, as the render and the drawing both have them (Lawrence, v11) */
export function CoreCutout() {
  return <>{CORE_SOLIDS.map((s, k) => {
    if (s.t !== "cyl") return null;
    const c = coin(s.c[0], s.c[1], s.c[2], s.r, s.h);
    return <g key={k}><path d={c.side} /><ellipse cx={f(c.cx)} cy={f(c.cy)} rx={f(c.rx)} ry={f(c.ry)} /></g>;
  })}</>;
}

/** the pieces, back to front (the model's order); then the signals */
export function Pieces() {
  return (
    <g className="sd-vec sd-pieces" transform={T}>
      {PIECES.map((p) => <g key={p.i} className={`sd-pc${p.i === CORE.i ? " sd-core" : ""}`} data-i={p.i}>{p.solids.map((s, k) => <Draw key={k} s={s} />)}</g>)}
      <g className="sd-sigs" mask="url(#sd-m-core)">{STATIONS.map((s) => <circle key={s.i} r="7" cx="0" cy="0" />)}</g>
    </g>
  );
}
