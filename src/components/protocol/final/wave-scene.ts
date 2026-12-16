// The Protocol hero's drawing (Lawrence 2026-12-12): the "Entrance" handoff (04_references/raw/2026-12-12-protocol-entrance-handoff/Protocol/
// scene.js and mount.js), ported to the site. Nine satin-porcelain fins in an isometric plate; the centre is one emerald glass shard. On load the
// dimension lines trace in, the fins grow in pairs and the glass forms from the left (2.1 s). On scroll the camera turns to plan, the outer fins
// become ink, and the glass forks into two branches (one resharding event: nine rows on the left, ten on the right; not a live counter).
// WebGL2 draws the fins and the glass (./wave-shaders.ts); a 2D canvas draws the floor, the dimension strings and the pins; browsers without
// WebGL2 get the handoff's projected paths. The drawing and its motion are the handoff's, unchanged; only the placement on narrow screens is the
// site's (the copy keeps the site's type, so the art sits in the room under it).
import { FRAG, VERT } from "./wave-shaders";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const S = (x: number, y: number, p: number) => { const t = clamp((p - x) / (y - x)); return t * t * (3 - 2 * t); };
const mix = (x: number, y: number, t: number) => x + (y - x) * t;
type Pt = [number, number];

type Draw = ((size: number, unit: number, dpr: number, a: number, v: number, b: number, z: number, axes: number[], crest: number, surge: number,
  peak: number, traceEnd: number, alpha: number, settings: number[], intro: number) => HTMLCanvasElement) & { available: () => boolean };

function renderer(): Draw | null {
  const surface = document.createElement("canvas");
  const gl = surface.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader) ?? "shader");
    gl.attachShader(program, shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) ?? "program");
  gl.useProgram(program);
  const data: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], i: number) => { for (const p of [a, b, c, a, c, d]) data.push(...p, i); };
  const divisions = 490;   // intervals per fin
  for (let j = 0; j < divisions; j++) {
    const x = 2 * j / divisions - 1, X = 2 * (j + 1) / divisions - 1;
    // top and end faces split at mid-width for smoothly bevelled edge attributes
    for (let y = -1; y <= 0; y++) quad([x, y, 1], [x, y + 1, 1], [X, y + 1, 1], [X, y, 1], 0);
    for (const y of [-1, 1]) quad([x, y, 0], [x, y, 1], [X, y, 1], [X, y, 0], 1);
  }
  for (const x of [-1, 1]) for (let y = -1; y <= 0; y++) quad([x, y, 0], [x, y + 1, 0], [x, y + 1, 1], [x, y, 1], 2);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  const location = gl.getAttribLocation(program, "point");
  gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  const loc = (name: string) => gl.getUniformLocation(program, name);
  const phase = loc("phase"), scale = loc("scale"), axis = loc("axis"), ratio = loc("ratio");
  const lift = loc("wave"), route = loc("route"), arrival = loc("arrival"), studio = loc("studio"), pass = loc("pass");
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let allocated = 0;
  const draw = ((size, unit, dpr, a, v, b, z, axes, crest, surge, peak, traceEnd, alpha, settings, intro) => {
    gl.uniform1f(arrival, intro);
    gl.uniform3fv(studio, settings);
    gl.uniform2f(route, traceEnd, alpha);
    gl.uniform3f(lift, crest, surge, peak);
    if (surface.width !== size) surface.width = surface.height = size;
    gl.viewport(0, 0, size, size); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(phase, a, v, b, z); gl.uniform4fv(axis, axes);
    gl.uniform2f(scale, 2 * unit / size, 2 * unit / size); gl.uniform1f(ratio, dpr);
    if (allocated !== size) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); allocated = size; }
    gl.uniform1i(pass, 1);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, data.length / 4, 10);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, size, size);
    gl.uniform1i(pass, 2);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, data.length / 4, b > 0 ? 2 : 1);
    return surface;
  }) as Draw;
  draw.available = () => !gl.isContextLost();
  return draw;
}

/** the soft contact shadow, evaluated once in the plane of the fins */
function floorMap() {
  const map = document.createElement("canvas"); map.width = 860; map.height = 720;
  const context = map.getContext("2d")!, pixels = context.createImageData(860, 720);
  for (let i = 0; i < 860 * 720; i++) {
    const x = i % 860 - 430, y = (i / 860 | 0) - 360;
    const dist = (dx: number, dy: number) => Math.hypot(Math.max(0, Math.abs(dx) - 245), Math.max(0, Math.abs(dy) - 200));
    const near = dist(x, y), far = dist(x - 22, y + 8);
    const o = i * 4;
    pixels.data[o] = 70; pixels.data[o + 1] = 55; pixels.data[o + 2] = 36;
    pixels.data[o + 3] = Math.round(89 * Math.exp(-near / 6) + 49 * Math.exp(-near / 23) + 29 * Math.exp(-((far / 65) ** 2)));
  }
  context.putImageData(pixels, 0, 0); return map;
}

/** where the art sits: the handoff's (narrow below 761 px, centred low; otherwise right of the copy), or a box the site gives: on narrow screens
 *  `room`, the CSS-px band under the copy the art is fitted into; on wide ones `left`, the CSS-px x the art (dimension strings included) must
 *  stay right of, so on 1100–1360 px screens it moves right and, if it must, shrinks, and `copyMid`, the copy's middle, which the plate rises
 *  toward at rest */
export type Place = { narrow: boolean; room?: { top: number; bottom: number }; left?: number; copyMid?: number };

type Scene = { render?: Draw | null; floor?: HTMLCanvasElement };

/** one frame. p: scroll progress 0–1; seconds: the clock of the travelling wave; material 0 frost, 1 satin (the hero's), 2 jade; intro: 0–2.2 s */
export function renderScene(scene: Scene, canvas: HTMLCanvasElement, p: number, seconds = 0, material = 1, lightX = 0, lightY = 0, intro = 2.2,
  place: Place = { narrow: false }) {
  const startAt = (row: number) => row === 0 ? .92 : .32 + (4 - Math.abs(row)) * .104 + (row > 0 ? .058 : 0);
  const extent = (row: number) => S(startAt(row), startAt(row) + (row === 0 ? 1.13 : .94), intro);
  const rise = (row: number) => S(0, .91, extent(row));
  // a periodic travelling profile shared by the mesh, the fallback and the markers
  const crest = (seconds * 94 + 216) % 324 - 324, surge = S(.018, .277, p);
  // continuous forward travel through the camera turn and the fork, beyond both outlets (x = 245) until the trailing slope clears
  const peak = -160 + 232 * p + 462 * S(.47, .94, p);
  const traceEnd = mix(-93, 245, S(.373, .79, p));
  const ramp = (d: number) => { const t = clamp((d + 17) / 34); return 17 * t * t + Math.max(d - 17, 0); };
  const c = canvas.getContext("2d")!, W = canvas.width, H = canvas.height, dpr = W / (canvas.clientWidth || innerWidth);
  const mobile = place.narrow;
  const move = S(.065, .405, p), a = move, v = S(.212, .39, p), b = S(.47, .925, p);
  const splitAt = (x: number) => b * (ramp(x + 51) - ramp(x - 17)) / 68;
  function height(x: number, row: number, dir = 0) {
    const r = row / 4, dx = x - crest - 65 * Math.sin(r * 1.85) + dir * splitAt(x) * 38;
    const u = .5 + .5 * Math.cos(dx * Math.PI / 162), base = 44 - 9 * a;
    // as the glass forks (b) the low ripple drops to 40 % of its height (Lawrence Dec 12), and it fades to still as the camera finishes its
    // turn (a), so the plan view, where the fork plays, has no waves (Dec 13); the same in the shader's profile
    const ripple = (43 - 19 * surge) * Math.exp(-.86 * r * r) * (1 - .88 * S(155, 258, Math.abs(x))) * u * u * (1 - .6 * b) * (1 - S(.55, 1, a));
    if (row) return base + ripple;
    const q = (x - peak + dir * splitAt(x) * 38) / (95 - 13 * b);
    // the crest rises 38 % less than the handoff's (Lawrence Dec 13: "not get so big"); the same in the shader
    return base + ripple * (1 - .36 * surge) + surge * .62 * (184 - 113 * b) * Math.exp(-q * q) * (1 - S(128, 255, x));
  }
  const spin = mix(.46, .785398, move), elev = mix(.358, .61548, move);
  const cs = Math.cos(spin), sn = Math.sin(spin), se = Math.sin(elev), ce = Math.cos(elev);
  const zoom = mix(mobile ? .93 : .97, .89, move);
  let unit = Math.min(W * (mobile ? .875 : .50), H * (mobile ? .63 : 1.05)) / 620 * zoom;
  let ox = Math.round(W * (mobile ? .5 : .709)), oy = Math.round(H * (mobile ? (H / dpr < 650 ? .704 : .675) : .51));
  // the drawing's reach either side of its origin, in model units: the dimension strings, their ticks and crosses, and on the right the green spill
  const reachL = 335, reachR = 365;
  if (mobile && place.room) {
    // the site's copy is taller than the handoff's: fit the plate (about 690 × 520 model units on screen) into the room under it, 24 px clear of
    // the screen's sides (critic v01), never larger than the handoff's size
    const top = place.room.top * dpr, bottom = place.room.bottom * dpr, side = 24 * dpr;
    unit = Math.min(unit, Math.max(0, bottom - top) / 520 * zoom, (W - 2 * side) / (reachL + reachR));
    oy = Math.round((top + bottom) / 2);
    ox = Math.round(W / 2 + (reachL - reachR) / 2 * unit);
  } else if (!mobile && place.left !== undefined) {
    // right of the copy with 48 px clear, and 40 px clear of the screen's right edge (critic v01); on 1100–1360 px screens it moves right and,
    // if it must, shrinks
    const left = place.left * dpr, right = W - 40 * dpr;
    if (right - left < (reachL + reachR) * unit) unit = Math.max(0, right - left) / (reachL + reachR);
    ox = Math.round(Math.max(left + reachL * unit, Math.min(ox, right - reachR * unit)));
    // at rest the plate rises half way toward the copy's middle, and settles back as the crest rises (the camera's turn needs the height)
    if (place.copyMid !== undefined) oy = Math.round(oy - Math.max(0, oy - place.copyMid * dpr) * .5 * (1 - surge));
  }
  const z = mix(44, 31, a) + surge * 23 * (1 - b);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  c.translate(ox, oy); c.scale(unit, unit);
  const project = (x: number, y: number, h = 0): Pt => [cs * x - sn * y, (sn * x + cs * y) * se - h * ce + z];
  function line(pts: Pt[], color: string | null, w: number, fill?: string | CanvasGradient) {
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    if (fill) { c.fillStyle = fill; c.closePath(); c.fill(); }
    if (color) { c.strokeStyle = color; c.lineWidth = w * dpr / unit; c.stroke(); }
  }
  c.save(); c.globalAlpha = (1 - v * .91) * S(.37, 1.42, intro);
  c.transform(cs, sn * se, -sn, cs * se, 0, z);
  if (!scene.floor) scene.floor = floorMap();
  // short contact shadows grow with each fin before joining
  if (intro < 2.05) {
    c.save(); c.globalAlpha = 1 - S(1.7, 2.05, intro);
    for (let row = -4; row <= 4; row++) {
      const len = 490 * extent(row);
      if (len < 1) continue;
      c.save(); c.globalAlpha *= rise(row);
      c.translate(-245, 46 * row);
      for (const [r, alpha] of [[2, .16], [6, .08], [10, .06], [17, .035], [26, .025], [38, .015]]) {
        c.fillStyle = "rgba(76,57,40," + alpha + ")";
        c.beginPath(); c.roundRect(-r, -14 - r, len + 2 * r, 28 + 2 * r, r); c.fill();
      }
      c.restore();
    }
    c.restore();
  }
  c.save(); c.globalAlpha *= S(1.7, 2.05, intro);
  c.drawImage(scene.floor, -430, -360); c.restore();
  c.globalAlpha *= S(1.56, 2.05, intro);
  const spill = c.createRadialGradient(244, 0, 0, 244, 0, 131);
  spill.addColorStop(0, "rgba(0,179,121,.29)"); spill.addColorStop(1, "rgba(0,179,121,0)");
  c.fillStyle = spill; c.fillRect(113, -131, 262, 262);
  c.restore();
  // dimension strings and witness marks share the model's ground plane
  const half = 14 + a, bankShift = 38 * b, outer = 184 + half + bankShift;
  const pen = dpr / unit, stroke = mobile ? .8 : 1.02;
  // follow the projected path length so dashes and corners are inked in sequence
  function rule(points: Pt[], opacity = .62, dashed = false, start = 0, duration = .36) {
    ink(points, opacity, dashed, S(start, start + duration, intro));
  }
  // t: how much of the path is inked, 0–1
  function ink(points: Pt[], opacity: number, dashed: boolean, t: number) {
    if (!t) return;
    let path = points;
    if (t < 1) {
      const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
      let left = t * lengths.reduce((sum, n) => sum + n, 0);
      path = [points[0]];
      for (let i = 0; i < lengths.length; i++) {
        const u = clamp(left / Math.max(.0001, lengths[i]));
        path.push(points[i].map((val, k) => mix(val, points[i + 1][k], u)) as Pt);
        left -= lengths[i]; if (left <= 0) break;
      }
    }
    c.save(); c.globalAlpha = opacity; c.lineCap = "round"; c.lineJoin = "round";
    if (dashed) c.setLineDash([4.4 * pen, 4.2 * pen]);
    line(path, "#454941", stroke); c.restore();
  }
  function dimension(u: Pt, w: Pt, start: number, duration: number) {
    rule([u, w], .62, false, start, duration);
    for (const [tip, other] of [[u, w], [w, u]]) {
      const dx = other[0] - tip[0], dy = other[1] - tip[1];
      const k = (mobile ? 5.2 : 8.3) * pen / Math.hypot(dx, dy);
      const at = start + (tip === u ? .035 : duration - .055);
      for (const sign of [-1, 1]) rule([tip, [tip[0] + k * (dx - sign * .39 * dy), tip[1] + k * (dy + sign * .39 * dx)]], .62, false, at, .135);
    }
  }
  {
    const P = project;
    dimension(P(-245, outer + 46), P(245, outer + 46), .15, .64);
    dimension(P(279, outer), P(279, -outer), .71, .48);
    for (const x of [-245, 245]) rule([P(x, outer + 9), P(x, outer + 63)], .54, false, x < 0 ? .04 : .64, .2);
    for (const y of [-outer, outer]) rule([P(252, y), P(294, y)], .54, false, y > 0 ? .67 : 1.05, .2);
    for (const [x, y, at] of [[-291, outer, 0], [302, 0, .85], [-275, -outer, .16]]) {
      // the outlet's cross gives way to the split's dimension (below)
      const fade = x === 302 ? 1 - S(.05, .4, b) : 1;
      if (!fade) continue;
      rule([P(x - 12, y), P(x + 12, y)], .43 * fade, false, at, .13);
      rule([P(x, y - 16), P(x, y + 16)], .43 * fade, false, at + .055, .13);
    }
    rule([P(-291, outer), P(-256, outer)], .39, false, .08, .19);
    rule([P(-245, -outer - 46), P(-245, -outer - 2)], .38, false, .15, .18);
    rule([P(-276, -outer), P(-240, -outer)], .38, false, .21, .19);
    rule([P(-215, -outer - 33), P(186, -outer - 33)], .34, true, .25, .72);
    rule([P(-334, 0), P(-241, 0)], .56, true, .02, .34);
    // the outlet's dashed witness splits with the green (Lawrence Dec 13): one line follows each branch out of the plate, and a dimension with
    // arrows at both tips draws on between them, from its middle outward, then its heads
    const gap = 38 * b;
    for (const d of b ? [-1, 1] : [0]) rule([P(245, d * gap), P(310, d * gap)], .53, true, 1.68, .36);
    const opened = S(.42, .9, b) * S(1.68, 2.04, intro);
    if (opened) {
      const x = 297, shaft = S(0, .7, opened), heads = S(.62, 1, opened);
      for (const d of [-1, 1]) ink([P(x, 0), P(x, d * gap)], .62, false, shaft);
      if (heads) for (const [tip, other] of [[P(x, -gap), P(x, gap)], [P(x, gap), P(x, -gap)]]) {
        const dx = other[0] - tip[0], dy = other[1] - tip[1];
        const k = (mobile ? 5.2 : 8.3) * pen / Math.hypot(dx, dy);
        for (const sign of [-1, 1]) ink([tip, [tip[0] + k * (dx - sign * .39 * dy), tip[1] + k * (dy + sign * .39 * dx)]], .62, false, heads);
      }
    }
    rule([P(0, -outer - 80), P(0, -outer + 2)], .54, true, .4, .23);
    rule([P(0, outer), P(0, outer + 104)], .66, true, 1.32, .34);
    if (intro < 2.05) {
      // the ruled footprint resolves into the moving solid rows
      for (let row = -4; row <= 4; row++) {
        const y = 46 * row, alpha = .32 * (1 - S(.73, 1, extent(row)));
        if (alpha <= 0) continue;
        for (const d of [-1, 1]) rule([P(-245, y + d * 14), P(245, y + d * 14)], alpha, false, .035 + .042 * (row + 4) + (d + 1) * .025, .67);
        rule([P(-245, y - 14), P(-245, y + 14)], alpha, false, .025 + .042 * (row + 4), .16);
        rule([P(245, y - 14), P(245, y + 14)], alpha, false, .69 + .042 * (row + 4), .15);
      }
    }
  }
  if (scene.render === undefined) {
    try { scene.render = renderer(); } catch (error) { console.warn("Using projected paths for Protocol.", error); scene.render = null; }
  }
  if (scene.render && scene.render.available()) {
    const size = Math.ceil(unit * 353 / zoom) * 2;
    const aa = dpr < 1.4 && size < 1280 ? 2 : 1;
    const mesh = scene.render(Math.round(size * aa), unit * aa, dpr * aa, a, v, b, z, [cs, sn, se, ce], crest, surge, peak, traceEnd, S(.37, .46, p),
      [material, lightX, lightY], intro);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = "high";
    c.drawImage(mesh, Math.round(ox - size * .5), Math.round(oy - size * .5), size, size); c.restore();
  } else {
    // the geometry-preserving fallback for browsers without WebGL2
    const grad = (x: number, y: number, X: number, Y: number, ...stops: string[]) => {
      const g = c.createLinearGradient(x, y, X, Y); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g;
    };
    let surfaceMix = v;
    const face = (pts: Pt[], color: string | CanvasGradient) => {
      line(pts, null, 0, color);
      if (!surfaceMix) return;
      c.save(); c.globalAlpha = surfaceMix; line([...pts, pts[0]], "#363833", .85, "#f6f5f1"); c.restore();
    };
    for (let j = -4; j <= 5; j++) {
      const row = j > 0 ? j - 1 : j, dir = j > 0 ? 1 : -1;
      if ((!b && j === 1) || extent(row) < .002) continue;
      surfaceMix = row ? v : 0;
      const vertex = (x0: number, t: number, h = 1) => {
        const x = -245 + (x0 + 245) * extent(row);
        const shift = splitAt(x), w = mix(14, 15, a);
        let y = row * 46 + dir * bankShift + t * w;
        if (row === 0) y = b === 0 ? t * w : dir * mix(w * .5, 38, shift) + t * w * (.5 + .5 * shift);
        return project(x, y, h * rise(row) * height(x, row, row === 0 ? dir : 0));
      };
      const curve = (t: number, h: number) => Array.from({ length: 491 }, (_, k) => vertex(k - 245, t, h));
      const far = curve(-1, 1), near = curve(1, 1);
      face([...near, ...curve(1, 0).reverse()], !row ? grad(0, -160, 0, 45, "#76ebc4", "#008d60", "#034b3b") : grad(0, -120, -35, 82, "#fff", "#d8d1c9", "#aca497", "#e1dbd3"));
      face([far[490], near[490], vertex(245, 1, 0), vertex(245, -1, 0)], !row ? "#006047" : grad(...near[490], ...vertex(245, 1, 0), "#d3cbc2", "#aaa295"));
      if (row === 0 && b) {
        line([...far, ...near.slice().reverse()], null, 0, grad(-240, -75, 165, 88, "#00885d", "#69e5be", "#006b4e"));
        line(dir < 0 ? far : near, "#363833", .85);
        line((dir < 0 ? near : far).slice(186), "#363833", .85);
        line(Array.from({ length: 491 }, (_, k) => { const x = mix(-245, traceEnd, k / 490); return project(x, dir * 38 * splitAt(x), height(x, 0, dir)); }), "#90ffda", 1.45);
      } else face([...far, ...near.reverse()], !row ? grad(-240, -75, 165, 88, "#00885d", "#69e5be", "#006b4e") : grad(-226, -108, 242, 88, "#faf8f4", "#fff", "#e3dcd3"));
      if (!row && !b && p > .37) {
        c.save(); c.globalAlpha = S(.37, .46, p);
        line(Array.from({ length: 491 }, (_, k) => { const x = mix(-245, traceEnd, k / 490); return project(x, 0, height(x, 0)); }), "#90ffda", 1.45); c.restore();
      }
      if (surfaceMix) {
        c.save(); c.globalAlpha = .35 * surfaceMix;
        for (let x = -210; x <= 210; x += 35) line([vertex(x, -1), vertex(x, 1)], "#4b4d48", .7);
        c.restore();
      }
    }
  }
  {
    // fold the dashed centre witness over the near fin
    const y = 184 + bankShift, h = height(0, 4) * rise(4);
    rule([project(0, y - half, h), project(0, outer, h), project(0, outer, 0)], .54, true, .99, .34);
  }
  const trajectory = (x: number, d: number) => project(x, d * 38 * splitAt(x), height(x, 0, d));
  const dp = dpr / unit * (mobile ? .76 : 1);
  function pin([x, y]: Pt, s: number) {
    c.save(); c.translate(x, y); c.scale(dp * s, dp * s);
    for (const r of [15, 43]) {
      c.setLineDash(r === 43 ? [1, 4] : []); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2);
      c.strokeStyle = r === 43 ? "#203931aa" : "#006b4e"; c.lineWidth = .85; c.stroke();
    }
    c.fillStyle = "#f6f5f1"; c.fillRect(-8, -8, 16, 16); c.fillStyle = "#00dc8d"; c.fillRect(-7, -7, 14, 14); c.restore();
  }
  c.lineJoin = c.lineCap = "round";
  // track the central surge, then the two separate lower crests
  for (const x of [crest, crest + 324]) {
    const weight = (1 - S(143, 240, Math.abs(x))) * (1 - surge) * S(1.68, 2.11, intro);
    if (weight <= 0) continue;
    c.save(); c.globalAlpha = weight * (.76 + .24 * v);
    pin(trajectory(x, 0), .62 + .38 * weight); c.restore();
  }
  if (surge > 0 && intro > 1.64) {
    c.save(); c.globalAlpha = S(1.64, 2.03, intro) * surge * (.76 + .24 * S(.34, .47, p));
    for (const d of b ? [-1, 1] : [0]) {
      let x = peak;
      for (let i = 0; i < 4; i++) x = peak - d * splitAt(x) * 38;
      // the wave exits; the two indicators settle inside the visible channels
      if (x > 108) x = 108 + 106 * (1 - Math.exp(-(x - 108) / 106));
      pin(trajectory(x, d), .92 - .29 * b);
    }
    c.restore();
  }
  c.restore();
}

export type WaveParts = { wrap: HTMLElement; stage: HTMLElement; canvas: HTMLCanvasElement; copy: HTMLElement };

/** the scroll and the clock (the handoff's mount.js): progress runs over the tall wrapper; the 2.1 s entrance plays once (scrolling straight away
 *  completes it by 15 % progress), then the waves keep travelling while the hero is on screen. Reduced motion: assembled, three still frames.
 *  `narrowBelow`: the width (CSS px) under which the copy sits above the art. Returns the cleanup. */
export function mountWave({ wrap, stage, canvas, copy }: WaveParts, narrowBelow = 1100) {
  const scene: Scene = {};
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, arrival = 0, seconds = 0, progress = 0, last = performance.now();
  let lightX = 0, lightY = 0, aimX = 0, aimY = 0, gone = false;
  const light = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || reduced.matches) return;
    aimX = e.clientX / innerWidth * 2 - 1; aimY = e.clientY / innerHeight * 2 - 1;
  };
  const reset = () => { aimX = aimY = 0; };
  stage.addEventListener("pointermove", light); stage.addEventListener("pointerleave", reset);
  const request = () => { if (!raf && !gone) raf = requestAnimationFrame(draw); };
  function draw(now: number) {
    raf = 0;
    const h = stage.clientHeight, w = stage.clientWidth, d = Math.min(devicePixelRatio, 1.5);
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    const box = wrap.getBoundingClientRect();
    const target = Math.min(1, Math.max(0, -box.top / (wrap.offsetHeight - .72 * h)));
    const visible = box.bottom > 0 && box.top < innerHeight;
    const dt = Math.max(0, now - last);
    if (!reduced.matches && visible) seconds += Math.min(65, dt) * .001;
    progress = Math.abs(target - progress) < .0004 || reduced.matches ? target : progress + (target - progress) * (1 - Math.exp(-dt / 82));
    const k = 1 - Math.exp(-dt / 240);
    lightX += (aimX - lightX) * k; lightY += (aimY - lightY) * k;
    last = now;
    arrival = Math.max(arrival, Math.min(2.2, seconds), 2.2 * Math.min(1, progress / .15));
    const narrow = w < narrowBelow;
    const s = stage.getBoundingClientRect(), t = copy.getBoundingClientRect();
    const place: Place = narrow ? { narrow, room: { top: t.bottom - s.top + 24, bottom: h - 24 } }
      : { narrow, left: t.right - s.left + 48, copyMid: (t.top + t.bottom) / 2 - s.top };
    const p = reduced.matches ? (target < .287 ? 0 : target < .711 ? .425 : 1) : progress;
    renderScene(scene, canvas, p, reduced.matches ? 0 : seconds, 1, lightX, lightY, reduced.matches ? 2.2 : arrival, place);
    if (progress !== target || (!reduced.matches && visible)) request();
  }
  const observer = new ResizeObserver(request);
  observer.observe(stage);
  addEventListener("scroll", request, { passive: true }); reduced.addEventListener("change", request);
  request();
  return () => {
    gone = true; cancelAnimationFrame(raf);
    stage.removeEventListener("pointermove", light); stage.removeEventListener("pointerleave", reset);
    observer.disconnect(); removeEventListener("scroll", request); reduced.removeEventListener("change", request);
  };
}
