// Chain Abstraction, System (version D, 2026-12-15, Lawrence: «only have one isometric graphic, and not a second image … work harder on the
// isometric design, keeping in the style of our good isometric looks, but I want it to make sense»). One exploded isometric stack in the site's
// hand (../foundation/b/iso.ts, as ./AccountHub.tsx and ./NextIso.tsx: white tops, light grey sides, ink hairlines, a dotted floor, one mint
// accent, small mono labels), where every layer draws what its legend line says.
// The order is what each piece is built on (D509, from docs.near.org, Dec 15, 2026), numbered from the top down, the way the page reads, from
// you to the foundation (Lawrence, Dec 15: «your account is #1 and chain sigs are #4»):
//   CHAINS               four chains on the floor, each with its own sign (Unlocks' signs);
//   04 CHAIN SIGNATURES  the foundation: addresses derived from your NEAR account, signed for by the MPC signer; one signer, spokes to a port
//                        above every chain;
//   03 OMNIBRIDGE        built on Chain Signatures (it signs outbound transfers through them): a track joining a port above each chain's,
//                        an asset moving chain to chain along it;
//   02 INTENTS           settles on NEAR (its Verifier contract) and moves assets in and out through bridges: a stated outcome (a dashed box)
//                        becomes a settled one (a solid box);
//   01 YOUR ACCOUNT      on top, Unlocks' account block (one identity); its thread runs down through the layers to the signer. White at rest
//                        like every layer; its top and thread turn mint only when line 1 is pointed at (Lawrence, Dec 15).
// Dashed drops join each chain to its ports above. The layer tops are solid (a ghost of a hidden chain read as a box on the plate above it).
// [data-part] 1..4 are the legend's lines in this order, top down (ChainAbstraction.tsx shows SYSTEM.legend reordered for this drawing); ./motion.ts
// lights the part a line points at and the line a part is pointed at. The markup is the still; CSS moves the asset chain to chain and draws
// the thread on line 4, and stops the asset for reduced motion.
import { P, f, line, pts, box, coin, floorDots, onTop, INK, TOP, SIDE_L, SIDE_R, type V } from "../foundation/b/iso";
import "./system-iso.css";

const U = 22;
const X = (x: number, y: number, z = 0): V => { const p = P(x, y, z); return [p[0] * U, p[1] * U]; };
const path = (ps: [number, number, number][]) => line(ps.map(([x, y, z]) => P(x, y, z)), U);

// the world: plates 5 × 5, the chains at their corners; the layers far enough apart that each one's contents show between them (v01's 6 × 6
// plates 1.8 apart hid one another's contents)
const N = 5, T = 0.16;
const Z = { sign: 3.0, bridge: 6.3, intent: 9.6, account: 13.4 };
const CORNERS: [number, number][] = [[0.8, 0.8], [4.2, 0.8], [4.2, 4.2], [0.8, 4.2]];   // back, right, front, left
const CH = { s: 1.0, h: 0.8 };                                                        // a chain block, on the floor
const MID = 2.5;
const SIGNS = [
  "M21.6,15.6a6,6 0 1,1 -12,0a6,6 0 1,1 12,0z",          // a circle
  "M10.6,10.6h10v10h-10z",                              // a square
  "M15.6,9.4l6.4,11.2h-12.8z",                          // a triangle
  "M15.6,8.8l6.8,6.8l-6.8,6.8l-6.8,-6.8z",              // a diamond
];

const Box = ({ b, className = "", top = TOP }: { b: ReturnType<typeof box>; className?: string; top?: string }) => (
  <g className={className}>
    <polygon points={b.l} fill={SIDE_L} stroke={INK} strokeWidth={0.75} strokeLinejoin="round" />
    <polygon points={b.r} fill={SIDE_R} stroke={INK} strokeWidth={0.75} strokeLinejoin="round" />
    <polygon className="ca-si-top" points={b.t} fill={top} stroke={INK} strokeWidth={0.75} strokeLinejoin="round" />
  </g>
);

/** a plate: its body (translucent top), at height z */
const Plate = ({ z }: { z: number }) => {
  const b = box(0, 0, z, N, N, T, U);
  return (
    <g className="ca-si-plate">
      <polygon points={b.l} fill={SIDE_L} stroke={INK} strokeWidth={0.75} strokeLinejoin="round" />
      <polygon points={b.r} fill={SIDE_R} stroke={INK} strokeWidth={0.75} strokeLinejoin="round" />
      <polygon className="ca-si-face" points={b.t} fill={TOP} fillOpacity={1} stroke={INK} strokeWidth={0.75} strokeLinejoin="round" />
      <polygon points={pts([P(0.3, 0.3, z + T), P(N - 0.3, 0.3, z + T), P(N - 0.3, N - 0.3, z + T), P(0.3, N - 0.3, z + T)], U)} fill="none" stroke={INK} strokeOpacity={0.22} strokeWidth={0.6} />
    </g>
  );
};

/** a small port ring on a plate top */
const Port = ({ x, y, z, r = 0.32, pass = false }: { x: number; y: number; z: number; r?: number; pass?: boolean }) => {
  const c = coin(x, y, z, r, 0.06, U);
  // pass: where the account's thread goes through a plate (not one of the layer's own ports; it lights only with line 4)
  return <ellipse className={pass ? "ca-si-pass" : "ca-si-port"} cx={f(c.cx)} cy={f(c.cy)} rx={f(c.rx)} ry={f(c.ry)} />;
};

/** a mono label at the plate's left corner, with a short leader */
const Label = ({ z, text }: { z: number; text: string }) => {
  const [a, b] = X(0, N, z);
  return (
    <g className="ca-si-lab">
      <path d={`M${f(a - 6)},${f(b)}H${f(a - 30)}`} />
      <text x={f(a - 36)} y={f(b + 3.5)} textAnchor="end">{text}</text>
    </g>
  );
};

export function SystemIso() {
  const zb = Z.bridge + T, zs = Z.sign + T, zi = Z.intent + T;
  // the bridge's track: round the four ports, on the bridge plate
  const track = [...CORNERS, CORNERS[0]].map(([x, y]) => [x, y, zb] as [number, number, number]);
  const trackD = path(track);
  // the asset's route for CSS offset-path (screen units, relative to the asset's own origin at the first port)
  // the asset's loop as keyframes: it moves port to port (an ease each leg) and rests at each chain (move, then hold)
  // (only over the three ports in view, left, front, right, front: the back port sits behind the plate above; critic, v06)
  const STOPS = [3, 2, 1, 2, 3];
  const o = X(CORNERS[3][0], CORNERS[3][1], zb);
  const at = (k: number) => { const p = X(CORNERS[k][0], CORNERS[k][1], zb); return `transform:translate(${f(p[0] - o[0])}px,${f(p[1] - o[1])}px)`; };
  const keys = STOPS.slice(0, 4).map((k, i) => `${i * 25}%,${i * 25 + 11}%{${at(k)}}`).join("") + `100%{${at(STOPS[4])}}`;
  const asset = coin(CORNERS[3][0], CORNERS[3][1], zb, 0.3, 0.22, U);
  // the account: a plinth and the mint-topped block (Unlocks' account, smaller)
  const plinth = box(1.3, 1.3, Z.account, 2.4, 2.4, 0.3, U), acc = box(1.65, 1.65, Z.account + 0.3, 1.7, 1.7, 0.65, U);
  const accTop = X(1.65, 1.65, Z.account + 0.95);
  // intents: the stated outcome (dashed, the back left) and the settled one (solid, the front right), an arrow between
  // (left to right on screen, through the middle, where the thread comes down from the account: the account states it, it settles)
  const stated = box(0.6, 3.3, zi, 1.1, 1.1, 0.55, U), settled = box(3.3, 0.6, zi, 1.1, 1.1, 0.55, U);
  const arrow = path([[1.8, 3.2, zi], [3.2, 1.8, zi]]), head = path([[2.98, 1.76, zi], [3.2, 1.8, zi], [3.16, 2.02, zi]]);
  // the signer
  const signer = coin(MID, MID, zs, 0.55, 0.28, U);

  const W0 = X(0, N, 0)[0] - 210,   // room for the longest label at its phone size (system-iso.css)
   W1 = X(N, 0, 0)[0] + 12, H0 = X(0, 0, Z.account + 0.95)[1] - 12, H1 = X(N, N, 0)[1] + 12;
  return (
    <svg className="ca-si" viewBox={`${f(W0)} ${f(H0)} ${f(W1 - W0)} ${f(H1 - H0)}`} fill="none" role="img" aria-labelledby="ca-si-d">
      <desc id="ca-si-d">An exploded stack, numbered from the top down as the legend: 1, your account on top, its thread running down through every layer to the signer; 2, Intents, a stated outcome becoming a settled one; 3, Omnibridge, moving an asset between chains; 4, Chain Signatures, the foundation, one signer with a line to every chain; four chains on the floor.</desc>

      {/* the floor and the chains */}
      <path className="ca-si-floor" d={floorDots(0, 0, N, N, U, 1)} />
      {/* the rail: the labels' leaders joined from 01 down to CHAINS, an open chevron at the foot (numbered from the top down, to the chains) */}
      <path className="ca-si-rail" d={`M${f(X(0, N, 0)[0] - 30)},${f(X(0, N, Z.account)[1])}V${f(X(0, N, 0)[1] + 10)}m-3.5,-4.5l3.5,4.5l3.5,-4.5`} />
      <Label z={0} text="CHAINS" />
      {CORNERS.map(([x, y], i) => {
        const b = box(x - CH.s / 2, y - CH.s / 2, 0, CH.s, CH.s, CH.h, U);
        return (
          <g key={i}>
            <Box b={b} />
            <path className="ca-si-sign" d={SIGNS[i]} transform={`${onTop(X(x - CH.s / 2, y - CH.s / 2, CH.h))} scale(${f((CH.s * U) / 31.2)})`} />
          </g>
        );
      })}
      {/* the drops: each chain up to its port on Chain Signatures (dashed); on up to Omnibridge after that plate */}
      {CORNERS.map(([x, y], i) => <path key={i} className="ca-si-drop" d={path([[x, y, CH.h], [x, y, zs]])} />)}

      {/* 04 CHAIN SIGNATURES (part 4): one signer, a line to a port above every chain */}
      <g className="ca-si-part" data-part="4">
        <Plate z={Z.sign} />
        {CORNERS.map(([x, y], i) => <path key={i} className="ca-si-spoke" d={path([[MID, MID, zs], [x, y, zs]])} />)}
        {CORNERS.map(([x, y], i) => <Port key={i} x={x} y={y} z={zs} r={0.26} />)}
        <path d={signer.side} fill={SIDE_R} stroke={INK} strokeWidth={0.75} />
        <ellipse className="ca-si-key" cx={f(signer.cx)} cy={f(signer.cy)} rx={f(signer.rx)} ry={f(signer.ry)} fill={TOP} stroke={INK} strokeWidth={0.75} />
        <ellipse className="ca-si-mark" cx={f(signer.cx)} cy={f(signer.cy)} rx={f(signer.rx * 0.45)} ry={f(signer.ry * 0.45)} />
        <Label z={zs} text="04 CHAIN SIGNATURES" />
      </g>
      {/* Omnibridge reaches each chain through Chain Signatures: drops from its ports down to theirs; the thread's last step into the signer */}
      {CORNERS.map(([x, y], i) => <path key={i} className="ca-si-drop" d={path([[x, y, zs], [x, y, zb]])} />)}
      <path className="ca-si-thread ca-si-thread--3" pathLength={1} d={path([[MID, MID, zb], [MID, MID, zs + 0.28]])} />

      {/* 03 OMNIBRIDGE (part 3): a track between the ports above each chain, an asset moving along it */}
      <g className="ca-si-part" data-part="3">
        <Plate z={Z.bridge} />
        <path className="ca-si-track" d={trackD} />
        {CORNERS.map(([x, y], i) => <Port key={i} x={x} y={y} z={zb} />)}
        <Port x={MID} y={MID} z={zb} r={0.18} pass />
        <style>{`@keyframes ca-si-move{${keys}}`}</style>
        <g className="ca-si-asset">
          <path d={asset.side} fill={SIDE_R} stroke={INK} strokeWidth={0.75} />
          <ellipse className="ca-si-key" cx={f(asset.cx)} cy={f(asset.cy)} rx={f(asset.rx)} ry={f(asset.ry)} fill={TOP} stroke={INK} strokeWidth={0.75} />
        </g>
        <Label z={zb} text="03 OMNIBRIDGE" />
      </g>
      <path className="ca-si-thread ca-si-thread--2" pathLength={1} d={path([[MID, MID, zi], [MID, MID, zb]])} />

      {/* 02 INTENTS (part 2): a stated outcome becomes a settled one */}
      <g className="ca-si-part" data-part="2">
        <Plate z={Z.intent} />
        <g className="ca-si-stated">
          <polygon points={stated.l} /><polygon points={stated.r} /><polygon points={stated.t} />
        </g>
        <path className="ca-si-arrow" d={arrow} /><path className="ca-si-arrow" d={head} />
        <Box b={settled} className="ca-si-settled" />
        <Port x={MID} y={MID} z={zi} r={0.22} pass />
        <Label z={zi} text="02 INTENTS" />
      </g>

      {/* 01 YOUR ACCOUNT (part 1) */}
      <g className="ca-si-part ca-si-acc" data-part="1">
        {/* the thread from the account down to Intents' port (under the plinth) */}
        <path className="ca-si-thread" pathLength={1} d={path([[MID, MID, Z.account], [MID, MID, zi]])} />
        <Box b={plinth} />
        <Box b={acc} className="ca-si-accb" />
        <g transform={onTop(accTop)}><circle className="ca-si-ring" cx={18.7} cy={18.7} r={7} /><circle className="ca-si-ring" cx={18.7} cy={18.7} r={2.6} /></g>
        <Label z={Z.account} text="01 YOUR ACCOUNT" />
      </g>
    </svg>
  );
}
