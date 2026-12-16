// The Atlas hero's engine (markup: AtlasHero.tsx). A port of the NEAR Atlas 4K handoff's src/atlas.js (2026-12-12): the terrain, the camera, the
// redistribution and the overlay keep its maths, its constants and its timing; what changed is the plumbing:
//   · globals → one mountAtlas(els) that returns its own dispose (frames, observers, listeners, GPU resources);
//   · progress reads the section's own top (−rect.top / (section height − stage height)), not scrollY, so the hero can sit anywhere on the page;
//   · the demo's header and menu are gone (the site's header stays); so are its scroll button and play preview (Lawrence Dec 12): the bar is
//     the three chapter steps;
//   · the signals pause when the hero is off screen; a lost WebGL context waits to be restored and builds again; without WebGL the handoff's
//     2D fallback draws on its own canvas (a canvas that held a WebGL context cannot give a 2D one).
// The terrain (height field, mesh, smoothing, the six-peak field) is built once per page load and kept across remounts.
import { FRAGMENT, VERTEX } from "./atlas-shaders";

const cl = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => ((x = cl(x)), x * x * (3 - 2 * x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const N = 252, side = N + 1;
// seed 711: the same value noise as the handoff
let field: Float32Array | null = null;
function noise(x: number, y: number) {
  if (!field) { let seed = 711; field = Float32Array.from({ length: 65536 }, () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648 - 1)); }
  const fl = field, i = Math.floor(x), j = Math.floor(y), at = (s: number, t: number) => fl[((i + s) & 255) + (((j + t) & 255) << 8)], a = ease(x - i), b = ease(y - j);
  return mix(mix(at(0, 0), at(1, 0), a), mix(at(0, 1), at(1, 1), a), b);
}

type Field = { grain: Float32Array; arms: Float32Array[]; mass: number; volume: number; masses: number[] };
type Terrain = { elevation: DataView; heights: Float32Array<ArrayBuffer>; triangles: Uint16Array<ArrayBuffer>; smoothed: Float32Array<ArrayBuffer>; field?: Field };

// the six community peaks, locked to mesh vertices
const ENDS: [number, number, number][] = [[-.64, -.13, .43], [-.24, -.56, .52], [.34, -.51, .48], [.66, .02, .46], [.25, .55, .51], [-.37, .47, .4]];
for (const p of ENDS) for (let j = 0; j < 2; j++) p[j] = Math.round(p[j] * N / 2) * 2 / N;
// each new watershed takes its share of the original height field on its own clock
const TIMING = [.035, 0, .075, .028, .09, .058];

function mountainOf(elevation: DataView) {
  return (x: number, z: number) => {
    if (Math.max(Math.abs(x), Math.abs(z)) >= 1) return 0;
    const u = 140 - 134 * x, v = 140 - 134 * z, i = Math.floor(u), j = Math.floor(v);
    const val = (a: number, b: number) => elevation.getUint16(2 * ((j + b) * 281 + i + a), true) / 4;
    const h = (mix(mix(val(0, 0), val(1, 0), u - i), mix(val(0, 1), val(1, 1), u - i), v - j) - 2130) / 2222.25;
    const f = ease(Math.hypot(x, z) * 10);
    return cl((h * (1 - .47 * ease((Math.hypot(x, z) - .21) / .58)) + f * (.019 * noise(18 * x, 20 * z) + .009 * noise(49 * x, 54 * z) + .004 * noise(103 * x, 89 * z))) * ease((1 - Math.max(Math.abs(x), Math.abs(z))) * 3.7));
  };
}

function build(bytes: ArrayBuffer): Terrain {
  const elevation = new DataView(bytes), mountain = mountainOf(elevation);
  const heights = new Float32Array(side * side * 5), tri: number[] = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const n = j * side + i, u = i * 2 / N - 1, v = j * 2 / N - 1;
    heights.set([u, v, mountain(u, v), 0, 1], n * 5);
    if (i && j) tri.push(n - side - 1, n - side, n, n, n - 1, n - side - 1);
  }
  // horizon shading towards the light on the left
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const n = j * side + i; let maxSlope = 0;
    for (let k = 2; k <= i; k++) { const l = j + Math.round(k * .24); if (l > N) break; maxSlope = Math.max(maxSlope, (heights[(l * side + i - k) * 5 + 2] - heights[n * 5 + 2]) * N / (2 * k)); }
    heights[n * 5 + 4] = 1 - .76 * ease((maxSlope - .32) / 1.05);
  }
  // generalise small elevation features only after the photographic detail has receded
  let smoothed = Float32Array.from({ length: side * side }, (_, i) => heights[i * 5 + 2]);
  let temp = new Float32Array(smoothed.length);
  for (let pass = 0; pass < 6; pass++) {
    const stride = pass % 2 === 0 ? 1 : side;
    for (let i = 0; i < smoothed.length; i++) {
      let acc = 0;
      const axis = stride === 1 ? i % side : Math.floor(i / side);
      for (let k = -4; k <= 4; k++) acc += smoothed[i + (Math.min(N, Math.max(0, axis + k)) - axis) * stride];
      temp[i] = acc / 9;
    }
    [temp, smoothed] = [smoothed, temp];
  }
  const topHeight = smoothed[(smoothed.length - 1) / 2];
  for (let i = 0; i < smoothed.length; i++) {
    const dist = Math.max(Math.abs(i % side - N / 2), Math.abs(Math.floor(i / side) - N / 2)) / (N / 2);
    smoothed[i] = smoothed[i] / topHeight * ease((1 - dist) * 6);
  }
  return { elevation, heights, triangles: new Uint16Array(tri), smoothed };
}

function makeField(t: Terrain): Field {
  const size = side * side, grain = new Float32Array(size), arms = ENDS.map(() => new Float32Array(size));
  let mass = 0, volume = 0;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const k = j * side + i, x = i * 2 / N - 1, z = j * 2 / N - 1, r = Math.hypot(x, z), border = ease((1 - Math.max(Math.abs(x), Math.abs(z))) * 5);
    const warp = noise(4 * x + 12, 4 * z), grain2 = noise(9 * x + 22, 9 * z);
    grain[k] = (.04 + .018 * warp + .008 * grain2) * border * ease(r * 5);
    mass += t.smoothed[k]; volume += grain[k];
    ENDS.forEach(([u, v, h], l) => {
      const p = x - u, q = z - v, f = ease(Math.hypot(p, q) * 6);
      const a = .66 * l + 1.04, cs = Math.cos(a), sn = Math.sin(a);
      const U = (p * cs + q * sn) * .86 + f * .041 * warp, V = (q * cs - p * sn) * 1.13 + f * .028 * grain2;
      const theta = Math.atan2(V, U), d = Math.hypot(U, V) * (1 + .115 * Math.sin(4 * theta + l) * f + .1 * Math.cos(3 * theta) * f);
      const val = h * Math.exp(-4.15 * d - 3 * d * d) * border;
      arms[l][k] = val; volume += val;
    });
  }
  return { grain, arms, mass, volume, masses: arms.map((arm) => arm.reduce((a, b) => a + b, 0)) };
}

let terrain: Promise<Terrain> | null = null;
const loadTerrain = (url: string) =>
  (terrain ??= fetch(url).then((r) => { if (!r.ok) throw Error(url); return r.arrayBuffer(); }).then(build).catch((e) => { terrain = null; throw e; }));

export type AtlasEls = {
  section: HTMLElement; stage: HTMLElement; land: HTMLCanvasElement; flat: HTMLCanvasElement; over: HTMLCanvasElement;
  copies: HTMLElement[]; steps: HTMLButtonElement[]; bar: HTMLElement;
};
export type AtlasOpts = { height: string; plate: string; marks: [string, string] };

export function mountAtlas(els: AtlasEls, o: AtlasOpts): () => void {
  const { section, stage, over: cv, copies, steps, bar } = els;
  const c = cv.getContext("2d")!;
  let disposed = false, T: Terrain | null = null, mountain: (x: number, z: number) => number = () => 0;
  const live = new Float32Array(side * side);
  let lastB: number | undefined, uploadedB: number | undefined;
  let W = 0, H = 0, m = false, R = 1, end = 1, pos = 0, signalFrame = 0, follow = 0, last = 0, actual = 0, visible = true, mono = "monospace";
  const reducedQ = matchMedia("(prefers-reduced-motion: reduce)");

  function redistribute(b: number) {
    if (lastB === b || !T) return ENDS;
    const { grain, arms, mass, volume, masses } = (T.field ??= makeField(T));
    const weights = TIMING.map((d) => ease((b - d) / .82)), base = ease(b / .88);
    const scale = mass / volume;
    const retained = 1 - base - weights.reduce((sum, t, i) => sum + (t - base) * masses[i] / volume, 0);
    for (let k = 0; k < live.length; k++) {
      let h = grain[k] * base;
      for (let j = 0; j < 6; j++) h += arms[j][k] * weights[j];
      live[k] = T.smoothed[k] * retained + h * scale;
    }
    lastB = b;
    return ENDS;
  }
  function at(x: number, z: number) {
    const u = cl((x + 1) / 2) * N, v = cl((z + 1) / 2) * N, i = Math.min(N - 1, Math.floor(u)), j = Math.min(N - 1, Math.floor(v)), k = j * side + i;
    return mix(mix(live[k], live[k + 1], u - i), mix(live[k + side], live[k + side + 1], u - i), v - j);
  }

  /* ------------------------------------------------------------------ WebGL: one 253 × 253 grid, a frozen depth prepass, the porcelain shading */
  let gl: WebGL2RenderingContext | null = null, prog: WebGLProgram | null = null, ready = false;
  const res: { buffers: WebGLBuffer[]; textures: WebGLTexture[]; shaders: WebGLShader[]; hBuffer: WebGLBuffer | null; img: WebGLTexture | null } = { buffers: [], textures: [], shaders: [], hBuffer: null, img: null };
  const plate = new Image();
  let bitmap: ImageBitmap | null = null;   // the plate, decoded into a bitmap: uploads faster than the <img>
  plate.decoding = "async";
  let plateReady = false;

  function initGL(): boolean {
    if (!gl || !T) return false;
    const g = gl;
    prog = g.createProgram()!;
    const shader = (kind: number, code: string) => {
      const sh = g.createShader(kind)!; g.shaderSource(sh, code); g.compileShader(sh);
      if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(sh) ?? "shader");
      g.attachShader(prog!, sh); res.shaders.push(sh);
    };
    shader(g.VERTEX_SHADER, VERTEX); shader(g.FRAGMENT_SHADER, FRAGMENT);
    g.linkProgram(prog); if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(prog) ?? "link");
    g.useProgram(prog); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL);
    const upload = (type: number, values: BufferSource) => { const b = g.createBuffer()!; res.buffers.push(b); g.bindBuffer(type, b); g.bufferData(type, values, g.STATIC_DRAW); };
    upload(g.ARRAY_BUFFER, T.heights); upload(g.ELEMENT_ARRAY_BUFFER, T.triangles);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 20, 0);
    res.hBuffer = g.createBuffer()!; res.buffers.push(res.hBuffer); g.bindBuffer(g.ARRAY_BUFFER, res.hBuffer); g.bufferData(g.ARRAY_BUFFER, live.byteLength, g.DYNAMIC_DRAW);
    g.enableVertexAttribArray(4); g.vertexAttribPointer(4, 1, g.FLOAT, false, 4, 0);
    uploadedB = undefined;
    const tex = (unit: number, loc: string) => {
      g.activeTexture(g.TEXTURE0 + unit); const t = g.createTexture()!; res.textures.push(t); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(g.getUniformLocation(prog!, loc), unit);
      for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
      for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST);
      return t;
    };
    res.img = tex(0, "sourceImage"); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
    const depthMap = tex(1, "sourceDepth");
    g.texImage2D(g.TEXTURE_2D, 0, g.DEPTH_COMPONENT24, 1536, 1024, 0, g.DEPTH_COMPONENT, g.UNSIGNED_INT, null);
    // the static depth prepass through the frozen source camera: visibility data, not a colour texture
    const fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, depthMap, 0);
    g.drawBuffers([g.NONE]); g.readBuffer(g.NONE);
    g.uniform1i(g.getUniformLocation(prog, "sourceDepth"), 0); g.uniform1i(g.getUniformLocation(prog, "sourcePass"), 1);
    const sync = (k: string, a: number, b: number, cc: number, d: number) => g.uniform4f(g.getUniformLocation(prog!, k), a, b, cc, d);
    sync("view", 768, 819.2, 706.56, 162.5088); sync("aspect", 1536, 1024, 696.32, 1);
    sync("state", Math.cos(-.45), Math.sin(-.45), 0, 0);
    g.viewport(0, 0, 1536, 1024); g.clear(g.DEPTH_BUFFER_BIT); g.drawElements(g.TRIANGLES, T.triangles.length, g.UNSIGNED_SHORT, 0);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(fb);
    g.uniform1i(g.getUniformLocation(prog, "sourcePass"), 0); g.uniform1i(g.getUniformLocation(prog, "sourceDepth"), 1);
    ready = true;
    if (plateReady) uploadPlate();
    return true;
  }
  function uploadPlate() {
    if (!gl || !prog || !ready || !res.img) return;
    const g = gl;
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, res.img);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, bitmap ?? plate);
    g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.uniform1f(g.getUniformLocation(prog, "loaded"), 1);
  }
  function freeGL() {
    if (gl && !gl.isContextLost()) {
      res.buffers.forEach((b) => gl!.deleteBuffer(b)); res.textures.forEach((t) => gl!.deleteTexture(t)); res.shaders.forEach((s) => gl!.deleteShader(s));
      if (prog) gl.deleteProgram(prog);
    }
    res.buffers = []; res.textures = []; res.shaders = []; res.hBuffer = null; res.img = null; prog = null; ready = false;
  }

  /* ------------------------------------------------------------------ the overlay (Canvas 2D, CSS pixels): arcs, signals, markers */
  function line(points: number[][], col: string, width = .7, dash: number[] = []) {
    c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = col; c.lineWidth = width; c.setLineDash(dash); c.stroke();
  }
  function point(x: number, y: number, r: number, color: string) { c.fillStyle = color; c.fillRect(x - r / 2, y - r / 2, r, r); }
  function ring(x: number, y: number, r: number, col: string, dash: number[] = []) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.setLineDash(dash); c.strokeStyle = col; c.lineWidth = .85; c.stroke(); }

  function drawLand(a: number, b: number) {
    const ends = redistribute(b);
    const settle = .63 * a + .37 * ease((a - .08) / .92), turn = ease((a - .24) / .76);
    const angle = mix(-.45, .025, turn), ca = Math.cos(angle), sa = Math.sin(angle);
    const w0 = m ? Math.min(W * .82, H * .405) : Math.min(W * .534, H * .94);
    const w1 = m ? W * .46 : Math.min(W * .292, H * .555);
    const width = mix(w0, w1, .22 * a + .78 * settle);
    const depth = width * mix(.218, .69, turn);
    const X = W * (m ? .50 : .714);
    const alt0 = Math.min(w0 * 1.21, H * (m ? .339 : .704));
    const alt1 = m ? Math.min(W * .51, H * .16) : Math.min(W * .202, H * .32);
    const altitude = mix(alt0, alt1, settle);
    const start = m ? H * .847 : H * .918, finish = m ? H * .751 : H * .588;
    const Y = mix(start, finish, settle) - Math.sin(a * Math.PI) * H * .012;
    const gen = ease((a - .35) / .44);
    // keep in step with the vertex shader's summit displacement
    function project(u: number, v: number, h?: number): [number, number] {
      if (h === undefined) h = mix(mountain(u, v), at(u, v), gen);
      const q = u * ca - v * sa;
      const dx = .67 * (1 - ease((a - .18) / .60)) * (.044 * ease((h - .51) / .3) - .064 * ease((h - .79) / .21) - .025 * (1 - ease((q + .09) / .075)) * ease((h - .69) / .09) * (1 - ease((h - .788) / .032)) + .037 * ease((q - .01) / .072) * ease((h - .6) / .24) * (1 - ease((h - .92) / .08)));
      return [X + width * (q + dx), Y + depth * (v * ca + u * sa) - altitude * h];
    }
    const reveal = ease((a - .755) / .23);
    if (gl && T) {
      if (ready && prog) {
        const g = gl;
        g.viewport(0, 0, els.land.width, els.land.height); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
        const send = (name: string, p: number, q: number, r: number, s: number) => g.uniform4f(g.getUniformLocation(prog!, name), p, q, r, s);
        if (uploadedB !== b && res.hBuffer) { g.bindBuffer(g.ARRAY_BUFFER, res.hBuffer); g.bufferSubData(g.ARRAY_BUFFER, 0, live); uploadedB = b; }
        send("view", X, Y, width, depth); send("aspect", W, H, altitude, R); send("state", ca, sa, b, a);
        g.drawElements(g.TRIANGLES, T.triangles.length, g.UNSIGNED_SHORT, 0);
      }
    } else if (T) {
      // no WebGL: the handoff's simplified fallback, on its own canvas
      const heights = T.heights, ctx = els.flat.getContext("2d")!; ctx.setTransform(R, 0, 0, R, 0, 0); ctx.clearRect(0, 0, W, H);
      // the outer flat skirt stays out (the live terrain fades it to paper; drawn here it ran past the stage's edge and under the bar)
      for (let j = 15; j < N - 15; j += 3) for (let i = 15; i < N - 15; i += 3) {
        const n = j * side + i, light = heights[n * 5 + 4], tone = mix(72 + 140 * light, 245, a);
        ctx.fillStyle = "rgb(" + tone + "," + tone + "," + (tone - 3) + ")"; ctx.strokeStyle = "#393d3d90"; ctx.lineWidth = .65; ctx.beginPath();
        for (const k of [n, n + 3, n + 3 + 3 * side, n + 3 * side]) ctx.lineTo(...project(heights[k * 5], heights[k * 5 + 1], mix(heights[k * 5 + 2], live[k], gen)));
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    const peak = project(0, 0), [x, y] = peak;
    c.globalAlpha = 1;
    const pts = ends.map(([u, v]) => project(u, v));
    function overlay(time: number) {
      c.clearRect(0, 0, W, H);
      c.save(); c.lineCap = "round";
      for (let i = 0; i < 6; i++) {
        const [sx, sy] = pts[i], [ex, ey] = pts[(i + 1) % 6];
        const f = ease((b - .57 - .041 * (i % 3)) / .27);
        if (!f) continue;
        const lift = Math.min(Math.hypot(ex - sx, ey - sy) * .145, H * .054);
        const loc = (t: number) => [mix(sx, ex, t), mix(sy, ey, t) - 4 * t * (1 - t) * lift] as [number, number];
        const segment = (u: number, v: number) => Array.from({ length: 33 }, (_, k) => loc(mix(u, v, k / 32)));
        const route = segment(0, f);
        line(route, "#faf9f4ec", m ? 3.7 : 5);
        line(route, "#233832", m ? 1.35 : 1.85);
        if (f < 1) {
          line(segment(Math.max(0, f - .19), f), "#00b77b", m ? 2 : 3);
          point(...loc(f), m ? 5 : 8, "#00dc8d");
        } else if (!reducedQ.matches) {
          // two offset signals run in opposite directions across the six links, one edge per 1.65 s
          for (let n = 0; n < 2; n++) {
            const q = n === 0 ? time / 1650 : 3.48 - time / 1650;
            const t = ((q % 6) + 6) % 6 - i;
            if (t < 0 || t > 1) continue;
            const tail = cl(t + (n ? .16 : -.16));
            line(segment(tail, t), "#00b67b", m ? 2.4 : 3);
            point(...loc(t), m ? 7 : 10, "#16392d");
            point(...loc(t), m ? 5 : 8, "#00ec9a");
          }
        }
      }
      for (let i = 0; i < 6; i++) {
        const [u, v] = ends[i], p = pts[i], t = ease((b - TIMING[i]) / .54);
        if (t > 0 && t < 1) {
          c.globalAlpha = ease(t * 5) * (1 - ease((t - .83) / .17));
          const tail = Array.from({ length: 18 }, (_, j) => { const f = Math.max(.002, t - j * .007); return project(f * u, f * v); });
          line(tail, "#007d56", 1.25); point(...tail[0], m ? 4 : 6, "#00dc8d");
        }
        c.globalAlpha = ease((t - .75) / .25);
        if (c.globalAlpha) {
          c.beginPath(); c.arc(...p, m ? 6 : 10, 0, Math.PI * 2); c.fillStyle = "#faf9f4"; c.fill();
          ring(...p, m ? 6 : 10, "#203d34"); point(...p, m ? 7 : 11, "#00dc8d");
        }
      }
      c.globalAlpha = 1 - ease((b - .32) / .25); ring(x, y, 15 - 8 * b, "#00774f"); point(x, y, 14 - 8 * b, "#00dc8d");
      c.globalAlpha = 1 - a; ring(x, y, m ? 27 : 49, "#26262699", [1, 4]);
      if (!m) {
        c.globalAlpha = reveal * (b < .5 ? 1 - ease((b - .04) / .25) : ease((b - .81) / .15));
        const [px, py] = b < .5 ? peak : pts[1];
        c.fillStyle = "#262626"; c.textAlign = "left"; c.font = "11px " + mono;
        line([[px, py], [px - 31, py - 31], [px - 109, py - 31]], "#26262699");
        c.fillText(b < .5 ? o.marks[0] : o.marks[1], px - 109, py - 40);
      }
      c.restore();
      // only the overlay keeps moving once the scene rests, and only while the hero is on screen
      if (b > .84 && !reducedQ.matches && visible && !disposed) signalFrame = requestAnimationFrame(overlay);
    }
    overlay(performance.now());
  }

  /* ------------------------------------------------------------------ scroll → progress → paint */
  const progressNow = () => cl(-section.getBoundingClientRect().top / end);
  const chapter = (p: number) => (p < .287 ? 0 : p < .711 ? 1 : 2);
  function paint(progress = progressNow()) {
    cancelAnimationFrame(signalFrame);
    let p = (pos = progress);
    if (reducedQ.matches) p = p < .287 ? 0 : p < .711 ? .46 : 1;
    const a = ease((p - .012) / .47), b = cl((p - .504) / .445);
    c.clearRect(0, 0, W, H);
    const idx = chapter(p);
    copies.forEach((el, i) => {
      const q = i === idx ? 1 : 0;
      el.style.opacity = String(q); el.style.translate = "0 " + (1 - q) * (p > i * .45 ? -28 : 28) + "px";
      el.setAttribute("aria-hidden", String(q < .1));
    });
    steps.forEach((el, i) => { el.style.setProperty("--fill", i <= idx ? "100%" : "0%"); el.setAttribute("aria-current", i === idx ? "step" : "false"); });
    const mask = m ? "none" : "linear-gradient(90deg,transparent " + (10 - 10 * a) + "%,rgba(0,0,0,.15) 35%,black 51%),linear-gradient(0deg,black 8%,transparent " + (34 + a * 17) + "%)";
    els.land.style.maskImage = mask; els.land.style.setProperty("-webkit-mask-image", mask);
    els.flat.style.maskImage = mask; els.flat.style.setProperty("-webkit-mask-image", mask);
    if (W && H) drawLand(a, b);
  }
  function resize() {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
    R = Math.min(devicePixelRatio || 1, 1.5);
    for (const k of [els.land, els.flat, cv]) { k.width = Math.round(W * R); k.height = Math.round(H * R); }
    c.setTransform(R, 0, 0, R, 0, 0);
    // phones (the handoff's rule), and portrait tablets too: our type is larger there than the handoff's desktop column allows (atlas.css keeps the same rule)
    m = (W <= 760 && H > 520) || (W < 1100 && H * 20 > W * 23);
    end = Math.max(1, section.offsetHeight - H);
    mono = getComputedStyle(bar).fontFamily || "monospace";
    paint();
  }
  const sectionTop = () => section.getBoundingClientRect().top + scrollY;
  // a chapter step scrolls to its chapter's rest (the handoff's stops)
  function go(i: number) {
    scrollTo({ top: sectionTop() + [0, .46, .97][i] * end, behavior: (reducedQ.matches ? "instant" : "smooth") as ScrollBehavior });
  }
  function track(now: number) {
    const target = progressNow(), dt = last ? Math.min(now - last, 60) : 16;
    last = now; actual += (target - actual) * (1 - Math.exp(-dt / 82));
    if (Math.abs(target - actual) < .00032) { actual = target; last = 0; follow = 0; } else follow = requestAnimationFrame(track);
    paint(actual);
  }
  const onScroll = () => {
    if (!visible) return;
    if (reducedQ.matches) { actual = progressNow(); paint(actual); }
    else if (!follow) { actual = pos; follow = requestAnimationFrame(track); }
  };
  const stepHandlers = steps.map((_, i) => () => go(i));
  const onReduced = () => paint();

  /* ------------------------------------------------------------------ lifecycle */
  const ro = new ResizeObserver(() => resize());
  const io = new IntersectionObserver(([e]) => {
    const was = visible; visible = e.isIntersecting;
    if (visible && !was) paint(); else if (!visible) { cancelAnimationFrame(signalFrame); cancelAnimationFrame(follow); follow = 0; last = 0; }
  });
  const onLost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(signalFrame); ready = false; prog = null; res.buffers = []; res.textures = []; res.shaders = []; res.hBuffer = null; res.img = null; };
  const onRestored = () => { try { initGL(); } catch { gl = null; els.flat.hidden = false; } paint(); };

  addEventListener("scroll", onScroll, { passive: true });
  reducedQ.addEventListener("change", onReduced);
  steps.forEach((s, i) => s.addEventListener("click", stepHandlers[i]));
  els.land.addEventListener("webglcontextlost", onLost);
  els.land.addEventListener("webglcontextrestored", onRestored);
  ro.observe(stage); io.observe(section);
  resize();

  loadTerrain(o.height).then((t) => {
    if (disposed) return;
    T = t; mountain = mountainOf(t.elevation);
    gl = els.land.getContext("webgl2", { alpha: true, antialias: true });
    if (gl) { try { initGL(); } catch (err) { console.warn("Atlas: WebGL setup failed, drawing the simplified terrain", err); freeGL(); gl = null; } }
    els.flat.hidden = !!gl; els.land.hidden = !gl;
    // decoded into a bitmap before the upload (Dec 15, 2026): handing texImage2D the <img> made the 3840x2560 plate's upload a ~105 ms block on
    // the main thread as the page arrived; decode() and createImageBitmap do that work off it, and the bitmap uploads in ~14 ms (measured)
    const onPlate = () => { if (disposed || plateReady) return; plateReady = true; uploadPlate(); paint(); };
    plate.src = o.plate;
    plate.decode().then(() => (typeof createImageBitmap === "function" ? createImageBitmap(plate).then((b) => { bitmap = b; }, () => {}) : undefined))
      .then(onPlate, () => { plate.onload = onPlate; if (plate.complete && plate.naturalWidth) onPlate(); });
    section.dataset.ready = "";
    paint();
  }).catch((err) => { console.warn("Atlas: terrain did not load", err); section.dataset.failed = ""; });

  return () => {
    disposed = true;
    cancelAnimationFrame(signalFrame); cancelAnimationFrame(follow);
    ro.disconnect(); io.disconnect();
    removeEventListener("scroll", onScroll);
    reducedQ.removeEventListener("change", onReduced);
    steps.forEach((s, i) => s.removeEventListener("click", stepHandlers[i]));
    els.land.removeEventListener("webglcontextlost", onLost); els.land.removeEventListener("webglcontextrestored", onRestored);
    plate.onload = null;
    freeGL();
    copies.forEach((el) => { el.style.opacity = ""; el.style.translate = ""; });
    delete section.dataset.ready;
  };
}
