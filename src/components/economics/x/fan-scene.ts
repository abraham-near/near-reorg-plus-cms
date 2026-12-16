// The Economics hero (D494, 2026-12-13): the "Graphic Handover" fan (04_references/raw/2026-12-13-economics-hero-handoff: HERO-BRIEF.md, preview.html,
// source/*.js), ported to TypeScript for the site. Use drives growth: 28 steps start low, a green wave reaches each step first and then lifts it,
// and the wave keeps travelling forward (0.8x) whatever the scroll does. Scrolling turns the glass and porcelain into flat outlined graphics,
// tilts the fan overhead and opens the ring into four groups of seven, aligned with the four facts of the first section below (#mature).
// The geometry, timing and colours are the handoff's, constant for constant (ground.js, motion.js, canvas.js, layout.js, mask.js, webgl.js,
// buffer.js, playback.js, interaction.js, offsets.js); what changed for the site:
//   - the parts come in as elements (./HeroFan.tsx), not ids; the progress is measured from the hero's own top, not the page's;
//   - the film is fetched from the media bucket instead of the embedded copy, in one of two encodes of the handoff's Fan.mp4 (2026-12-14,
//     06_tests/2026-12-14-economics-film-encode): AV1 10-bit with grain synthesis (2.7 MB) where the browser decodes AV1 smoothly and
//     power-efficiently, H.264 (4.3 MB) everywhere else, instead of 17.5 MB. Both keep 2000x1600 at 60 fps with keyframes at 0 and 4 s; the
//     entrance/cycle byte boundaries are read from the file itself (./film-cuts.ts) rather than offsets.js's constants. The stills stay in
//     /economics/fan/. The fetch follows /cms/'s redirect to the bucket, so the bucket must allow cross-origin GETs
//     (Access-Control-Allow-Origin: *); without that the fetch fails and the still shows;
//   - the review toolbar (scrubber, phase readout, Pause, Replay, "Test both ways"), window.filming, the later sections' step tracker (follow())
//     and the demo's navigation code are left out: the site's own header keeps its own behaviour;
//   - a still stands in where the film cannot play: under reduced motion (the composed pose at 4 s, no motion, normal page flow), or if the film
//     fails to load; the still goes through the same projection, so the drawing, the ground and the scroll transition are unchanged;
//   - the film pauses while the hero is off screen and resumes where it was (never seeks or restarts on scroll);
//   - destroy() removes every listener, frame callback, media URL and GPU resource.
// One clock: the displayed media timestamp (requestVideoFrameCallback / VideoFrame) drives fin() and the renderer; scroll drives geometry only.

import { filmCuts } from "./film-cuts";

type Pt = [number, number];
type Fin = { j: number; a: number; age: number; green: number; h: number };
type Mark = { d: string; start: number; duration: number; width: number; opacity: number; length: number };

export type FanParts = {
  /** the tall wrapper (#pass): its height is the sticky run */ pass: HTMLElement;
  /** the sticky 100svh header (#view) */ view: HTMLElement;
  /** the headline, lede and actions (.ui-hero__text) */ copy: HTMLElement;
  /** the 5:4 box the fan is framed in (#object) */ object: HTMLElement;
  video: HTMLVideoElement; gpu: HTMLCanvasElement; stage: HTMLCanvasElement;
  /** the round scroll arrow (.advance) */ button: HTMLButtonElement | null;
  /** Pause motion / Play motion (WCAG 2.2.2) */ pause: HTMLButtonElement | null;
  /** the first metrics row, whose left edge the four groups align to */ metrics: () => HTMLElement | null;
  /** the section after the hero (the advance button's target) */ next: () => HTMLElement | null;
  /** the stills' folder */ base?: string;
  /** the film's encodes, best first: the first the browser can play is used; `efficient` ones only where decoding is smooth and power-efficient */
  films?: Film[];
};
export type Film = { src: string; type: string; efficient?: boolean };
export type Fan = { ready: Promise<boolean>; destroy: () => void };

// ───────────────────────────────────────────── ground.js: orthographic coordinates shared with the Metal camera. No ground art in either movie.
const TAU = 2 * Math.PI, unit = 1000 / 6.35, cos = Math.cos, sin = Math.sin;
const project = (x: number, y: number, z = 0): Pt => [500 + x * unit, 400 + unit * (0.807403467 * (0.81 - z) - 0.59 * y)];
const initialPolar = (r: number, a: number, h = 0) => project(r * cos(a), r * sin(a), h);
const grid = (x: number, y: number) => project((x - y) * Math.SQRT1_2, (x + y) * Math.SQRT1_2);
const smooth = (x: number) => { x = Math.min(1, Math.max(0, x)); return x ** 3 * (10 + x * (-15 + 6 * x)); };
const marks: Mark[] = [];
function stroke(points: Pt[], start: number, duration: number, width: number, opacity: number) {
  let length = 0;
  points.forEach(([x, y], i) => { if (i) length += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]); });
  marks.push({ d: "M" + points.join("L"), start, duration, width, opacity, length });
}
for (let k = 0; k < 2; k++) {
  const a = -2.36 + k * Math.PI;
  stroke(Array.from({ length: 161 }, (_, i) => initialPolar(2.15, a + i * Math.PI / 160)), 0.14 + k * 0.12, 1.64, 1.12, 0.42);
  for (let i = 0; i < 48; i++) {
    const b = a + Math.PI * i / 48;
    stroke([initialPolar(2.19, b), initialPolar(i % 4 ? 2.25 : 2.31, b)], 0.24 + k * 0.12 + 1.58 * smooth(i / 48), 0.21, 1.1, 0.56);
  }
}
for (let k = 0; k < 4; k++) {
  const a = Math.PI / 4 + k * TAU / 4;
  for (let i = 0; i < 26; i++) {
    const r = 0.128 * i;
    stroke([initialPolar(r, a), initialPolar(r + 0.071, a)], 0.04 + k * 0.035 + 0.69 * i / 26, 0.12, 1.02, 0.43);
  }
}
stroke([grid(-2.28, -1.94), grid(-2.28, 1.94)], 0.6, 1.17, 1.15, 0.52);
for (const s of [-1, 1]) {
  const st = s < 0 ? 0.39 : 1.43;
  stroke([grid(-1.56, s * 1.92), grid(-2.42, s * 1.92)], st, 0.44, 1, 0.45);
  for (const u of [-1, 1]) stroke([grid(-2.28, s * 1.92), grid(-2.28 + 0.049 * u, s * 1.79)], st + 0.27, 0.26, 1.35, 0.68);
}
for (let i = 0; i < 2; i++) stroke([grid(-2.11 - 0.095 * i, -2.11 - 0.095 * (1 - i)), grid(-2.11 + 0.095 * i, -2.11 + 0.095 * (1 - i))], 0.31 + 0.1 * i, 0.28, 1.1, 0.65);

// ───────────────────────────────────────────── motion.js: a single advancing edge. Time is measured in fin spacings, with no wrap before first contact.
const count = 28, turn = 4, lead = 0.66, baseHeight = 0.12, first = 24;
// Integrating the speed curve makes the handoff smooth in height, speed and acceleration.
function glide(x: number, width: number) {
  const p = Math.max(0, Math.min(1, x / width));
  return width * p ** 4 * (2.5 - 3 * p + p * p) + Math.max(0, x - width);
}
function descent(age: number) {
  const x = Math.max(0, age - 0.32), firstSlope = 0.8 / count;
  if (age <= 5) return 1 - firstSlope * x;
  if (age >= count - lead) return 0;
  const cruise = (1 - firstSlope * (5 - 0.32 + 7)) / (7 + 4 + (count - lead - 23) / 2);
  return Math.max(0, 1 - firstSlope * x - (cruise - firstSlope) * glide(age - 5, 14) + cruise * glide(age - 23, count - lead - 23));
}
function fin(j: number, t: number): Fin {
  const index = (j - first + count) % count;
  const distance = t * count / turn - index;
  const age = distance < 0 ? distance : distance % count;
  const green = smooth((age + lead) / lead) * (1 - smooth((age - 4.75) / 1.8)) + smooth((age - count + lead) / lead);
  const u = Math.max(0, age - 0.32);
  const h = baseHeight + 1.46 * smooth(u / 3.05) * descent(age);
  return { j, a: -1.17 + j * TAU / count, age, green, h };
}

const mix = (x: number, y: number, u: number) => x + (y - x) * u;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const S = (x: number, a: number, b: number) => smooth((x - a) / (b - a));
const order = Array.from({ length: count }, (_, j) => j).sort((i, j) => sin(fin(j, 0).a) - sin(fin(i, 0).a));

// offsets.js's matched byte boundaries now come from the file (./film-cuts.ts): the entrance ends at loopStart; loopStart..filmEnd is the cycle
const entrance = 4.0, cycle = 4.0;

export function mountFan(parts: FanParts): Fan {
  const { pass, view, copy, object, video, gpu: surface, stage: canvas, button, pause: pauser } = parts;
  const base = parts.base ?? "/economics/fan/";
  const films = parts.films?.length ? parts.films : [{ src: base + "Fan.mp4", type: 'video/mp4; codecs="avc1.640033"' }];
  const g0 = canvas.getContext("2d");
  if (!g0) return { ready: Promise.resolve(false), destroy() {} };
  const g: CanvasRenderingContext2D = g0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const still = reduce.matches;   // read once: a change mid-visit applies on the next visit (the page flow is set by CSS at once)
  const off: (() => void)[] = [];
  const on = <K extends keyof WindowEventMap>(t: EventTarget, type: K | string, fn: EventListener, opt?: AddEventListenerOptions) => {
    t.addEventListener(type, fn, opt); off.push(() => t.removeEventListener(type, fn, opt));
  };
  let disposed = false, raf = 0, rvfc = 0;

  // ───────────────────────────────────────── layout.js
  let cx = 0, cy = 0, scale = 1, tilt = 0, openAmount = 0, winW = 1, winH = 1, travel = 0, margin = 0, clock = 0, then = performance.now();
  let span = 1;   // the open strip's share of the metrics' width (below 1 only while a short screen shrinks the opening arc)
  let art = { x: 0, y: 0, s: 1 }, held = false, speed = 1, dirty = true, dpr = 1, passTop = 0;
  function polar(r: number, a: number, h = 0): Pt {
    if (!tilt) return initialPolar(r, a, h);
    const pitch = 0.59 + 0.41 * tilt, up = Math.sqrt(Math.max(0, 1 - pitch * pitch));
    if (!openAmount) return [500 + unit * r * cos(a), 400 + unit * (up * (0.81 - h) - pitch * r * sin(a))];
    const p = openAmount, step = TAU / 28, idx = (a + 1.17) / step;
    const j = Math.round(idx), slot = (j + 15) % 28, k = slot - 13.5 + (idx - j), angle = k * step;
    const bend = 1 - p, delta = angle * bend + (0.0645704 * bend), length = mix(1.32 * unit * TAU, (winW - margin * 2) * span / scale, p);
    const reach = length / TAU, radial = (r - 1.32) * unit * mix(1, 0.21, p);
    let x: number, y: number;
    if (bend > 0.0001) {
      const R = reach / bend;
      x = R * (sin(delta) - sin(0.0645704 * bend)) + radial * sin(delta) + 0.085 * unit * bend;
      y = (R + radial) * cos(delta) - R * (1 + cos(Math.PI * bend)) * 0.5;
    } else { x = reach * angle; y = radial; }
    const gap = (Math.floor(slot / 7) - 1.5) * 0.012 * length;
    x += p * p * (gap - (slot - 13.5) * 0.0017 * length);
    return [500 + x, 400 + y];
  }
  function layout() {
    if (disposed) return;
    winW = view.clientWidth; winH = view.clientHeight; travel = still ? 0 : winH * (winW <= 860 ? 0.88 : 1.09);
    const box = object.getBoundingClientRect(), frame = view.getBoundingClientRect();
    art = { x: box.left - frame.left + box.width / 2, y: box.top - frame.top + box.height / 2, s: box.width / 1000 };
    const row = parts.metrics();
    margin = row ? row.getBoundingClientRect().left - frame.left : winW * 0.066;
    passTop = pass.getBoundingClientRect().top + scrollY;
    dpr = Math.min(1.5, devicePixelRatio); canvas.width = Math.round(winW * dpr); canvas.height = Math.round(winH * dpr);
    dirty = true; wake();
  }

  // ───────────────────────────────────────── canvas.js: the flat drawing (the fallback without WebGL) and the ground guides
  const path = (p: Pt[], fill: string, edge: string, w = 1) => {
    g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill();
    if (edge) { g.lineWidth = w; g.strokeStyle = edge; g.stroke(); }
  };
  const tint = (a: number[], b: number[], m: number) => "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * m)).join(",") + ")";
  const arc = (r: number, a: number, h: number) => Array.from({ length: 13 }, (_, i) => polar(r, a - 0.093 + i * 0.186 / 12, h));
  // Material change shares the projected contours with the solid fan.
  function piece({ a, h, green: m }: Fin) {
    const edge = "#1b1d1c", width = (winW < 700 ? 1 : 1.45) / scale;
    const panel = (points: Pt[], base: number[], green: number[]) => path(points, tint(base, green, m), edge, width);
    if (tilt < 1) {
      for (const i of [-1, 1]) {
        const b = a + i * 0.093;
        if (cos(b) * i > 0) continue;
        panel([polar(1.94, b, h), polar(0.7, b, h), polar(0.7, b), polar(1.94, b)], [232, 231, 228], [35, 205, 154]);
      }
      for (const r of [1.94, 0.7]) {
        if ((r > 1) === (sin(a) > 0)) continue;
        panel([...arc(r, a, h), ...arc(r, a, 0).reverse()], [245, 244, 241], [104, 239, 197]);
      }
    }
    panel([...arc(1.94, a, h), ...arc(0.7, a, h).reverse()], [255, 255, 255], [0, 229, 158]);
  }
  const guidePaths = marks.map((m) => new Path2D(m.d));
  function draw(t: number) {
    g.save(); g.translate(cx - scale * 500, cy - scale * 400); g.scale(scale, scale); g.lineJoin = "round";
    g.save();
    g.globalAlpha = (1 - tilt) * (1 - S(tilt, 0.035, 0.85)); g.translate(504, 505); g.scale(1, 0.59);
    const shadow = g.createRadialGradient(0, 0, 54, 0, 0, 352);
    for (const [s, c] of [[0, "#26231900"], [0.17, "#26231918"], [0.68, "#2623192b"], [0.82, "#26231934"], [0.91, "#26231912"], [1, "#26231900"]] as const) shadow.addColorStop(s, c);
    g.fillStyle = shadow; g.fillRect(-360, -360, 720, 720); g.restore();
    g.globalAlpha = 1 - tilt;
    marks.forEach((m, i) => {
      const pct = smooth((t - m.start) / m.duration); if (!pct) return;
      g.setLineDash(pct === 1 ? [] : [m.length * pct, m.length + 2]); g.strokeStyle = "rgba(42,49,45," + m.opacity + ")"; g.lineWidth = m.width; g.stroke(guidePaths[i]);
    });
    g.setLineDash([]);
    const pieces = order.map((j) => fin(j, t));
    for (const { a, h, green } of pieces) {
      if (tilt >= 1) break;
      g.save(); g.globalAlpha *= 1 - S(tilt, 0.035, 0.85) * (1 - green); g.filter = "blur(5px)"; g.fillStyle = green > 0.5 ? "#00b98432" : "#241d1217";
      g.beginPath(); g.ellipse(...polar(1.90, a), 19 + h * 17, 11 + h * 10, 0, 0, TAU); g.fill(); g.restore();
    }
    g.globalAlpha = 1; pieces.forEach(piece); g.restore();
  }

  // ───────────────────────────────────────── mask.js: the fan's silhouette, cut out of the ground guides
  function hull(points: Pt[]) {
    const b: Pt[] = [];
    for (const p of points) {
      while (b.length >= 2) {
        const [x, y] = b[b.length - 2], [u, v] = b[b.length - 1];
        if ((u - x) * (p[1] - y) > (v - y) * (p[0] - x)) break;
        b.pop();
      }
      b.push(p);
    }
    b.pop(); return b;
  }
  function silhouette(t: number) {
    let d = "";
    for (let j = 0; j < 28; j++) {
      const { h } = fin(j, t);
      const a = -1.17 + j * TAU / 28, pts: Pt[] = [];
      for (const z of [0, h]) for (const r of [0.7, 1.94]) for (let i = -3; i <= 3; i++) pts.push(polar(r, a + i * 0.093 / 3, z));
      pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      d += "M" + hull(pts).concat(hull(pts.reverse())).map((p) => p.map((x) => x.toFixed(2))).join("L") + "Z";
    }
    return d;
  }

  // ───────────────────────────────────────── webgl.js: project each point twice, once into the original film and once into the live camera
  let captured: VideoFrame | null = null, image: HTMLImageElement | null = null;
  /** the composed pose at 4 s instead of the film (reduced motion, or the film failing): through the projection (the still), or the flat drawing */
  let pose = false;
  let glFree: (() => void) | null = null;
  function pipeline(): ((t: number, p: number) => boolean) | null {
    const gl = surface.getContext("webgl2", { alpha: false, antialias: true, depth: true, preserveDrawingBuffer: false });
    if (!gl) return null;
    const program = gl.createProgram()!, shaders: WebGLShader[] = [];
    function compile(type: number, text: string) {
      const shader = gl!.createShader(type)!; gl!.shaderSource(shader, text); gl!.compileShader(shader);
      if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) throw Error(gl!.getShaderInfoLog(shader) ?? "shader");
      gl!.attachShader(program, shader); shaders.push(shader);
    }
    compile(gl.VERTEX_SHADER, `#version 300 es
 layout(location=0) in vec3 point;
 layout(location=1) in vec2 film;
 layout(location=2) in vec2 uv;
 layout(location=3) in vec3 material;
 out vec2 tex;out vec2 st;out vec3 mat;
 uniform vec4 camera;
 void main(){
   tex=film;st=uv;mat=material;
   vec2 pos=point.xy*camera.z+camera.xy;
   gl_Position=vec4(pos.x*2.-1.,1.-pos.y*2.*camera.w,point.z,1.);
 }`);
    compile(gl.FRAGMENT_SHADER, `#version 300 es
 precision highp float;
 in vec2 tex;in vec2 st;in vec3 mat;
 uniform sampler2D filmImage;
 uniform vec4 state;
 uniform float density;
 out vec4 color;
 float ease(float a,float b,float x){return smoothstep(a,b,x);}
 void main(){
  float p=state.x,tilt=state.y,unfold=state.z;
  vec3 source=min(texture(filmImage,tex).rgb*1.04,vec3(1.));
  if(mat.x<0.){
   vec2 f=min(tex,1.-tex);
   float edge=smoothstep(.0,.15,f.x)*smoothstep(.0,.17,f.y);
   color=vec4(mix(vec3(1.),source,edge*(1.-ease(.018,.162,p))),1.);
   return;
  }
  vec2 w=max(fwidth(st)/density,vec2(.0001));
  vec2 dist=min(st,1.-st)/w;
  float nearEdge=min(dist.x,dist.y);
  float top=1.-step(.5,mat.y);
  float weight=mix(.78,1.18,smoothstep(12.,38.,1./w.x));
  float border=1.-smoothstep(weight-.48,weight+.48,nearEdge);
  vec3 neutral=mix(mat.y<1.5?vec3(.96,.958,.951):vec3(.91,.907,.898),vec3(1.),top);
  vec3 emerald=mix(mat.y<1.5?vec3(.41,.94,.78):vec3(.14,.81,.625),vec3(0.,.89,.624),top);
  vec3 surface=mix(mix(neutral,emerald,mat.x),vec3(.105,.118,.113),border);
  float leave=ease(.05,.24,p);
  color=vec4(mix(source,surface,leave),1.);
 }`);
    gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) ?? "link");
    gl.useProgram(program);
    const loc = (name: string) => gl.getUniformLocation(program, name), camera = loc("camera"), state = loc("state"), density = loc("density");
    const data = new Float32Array(300000), buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    [3, 2, 2, 3].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, [0, 12, 20, 28][i]); });
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const pname of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, pname, gl.LINEAR);
    for (const pname of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, pname, gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    let head = 0, prev = -1, loaded = false;
    function put(x: number, y: number, z: number, s: number, t: number, u: number, v: number, m: number, f: number, a: number) {
      data[head++] = x; data[head++] = y; data[head++] = z; data[head++] = s; data[head++] = t;
      data[head++] = u; data[head++] = v; data[head++] = m; data[head++] = f; data[head++] = a;
    }
    const quad = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
    glFree = () => {
      // the GPU objects go; the context stays (the same canvas is reused by a remount: a lost context could not draw again)
      gl.deleteBuffer(buffer); gl.deleteTexture(texture); shaders.forEach((s) => gl.deleteShader(s)); gl.deleteProgram(program);
    };
    /** false while the film still shows and no picture (the film's frame or the still) is on the texture yet */
    return function render(t: number, p: number) {
      if (surface.width !== canvas.width || surface.height !== canvas.height) { surface.width = canvas.width; surface.height = canvas.height; }
      if (p < 0.39 && prev !== t) {
        const src: TexImageSource | null = image ?? (video.readyState >= 2 ? (captured ?? video) : null);
        if (src) { gl.bindTexture(gl.TEXTURE_2D, texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); prev = t; loaded = true; }
      }
      // cleared first, as in the source (webgl.js): an undrawn alpha:false canvas is black, and it multiplies over the whole hero (critic v01 #1)
      gl.viewport(0, 0, surface.width, surface.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!loaded && p < 0.39) return false;   // past 39 % the faces are flat ink and never sample the film
      head = 0;
      if (p < 0.163) for (let i = 0; i < 12; i += 2) { const u = quad[i], v = quad[i + 1]; put(u * 1000, v * 800, 0.95, u, v, 0, 0, -1, 0, 0); }
      if (p > 0.015) for (let j = 0; j < count; j++) {
        const { h, a, green } = fin(j, t), pitch = 0.59 + 0.41 * tilt, up = Math.sqrt(Math.max(0, 1 - pitch * pitch));
        const point = (r: number, b: number, z: number, u: number, v: number, f: number) => {
          const [x, y] = polar(r, b, z), [s, q] = initialPolar(r, b, z);
          put(x, y, (up * r * sin(b) - pitch * z) / 5, s / 1000, q / 800, u, v, green, f, a);
        };
        for (let face = 0; face < (tilt < 0.99999 ? 3 : 1); face++) for (let k = 0; k < 14; k++) for (let n = 0; n < 12; n += 2) {
          const u = (k + quad[n]) / 14, v = quad[n + 1], b = a - 0.093 + 0.186 * u;
          if (face === 0) point(0.70 + 1.24 * v, b, h, u, v, 0);
          else point(face === 1 ? 0.7 : 1.94, b, h * v, u, v, 1);
        }
        if (tilt < 0.99999) for (const side of [-1, 1]) for (let n = 0; n < 12; n += 2) {
          const u = quad[n], v = quad[n + 1]; point(0.7 + 1.24 * u, a + side * 0.093, h * v, u, v, 2);
        }
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, head);
      gl.uniform4f(camera, (cx - 500 * scale) / winW, (cy - 400 * scale) / winW, scale / winW, winW / winH);
      gl.uniform4f(state, p, tilt, openAmount, t); gl.uniform1f(density, dpr);
      gl.drawArrays(gl.TRIANGLES, 0, head / 10);
      return true;
    };
  }
  let renderGL: ((t: number, p: number) => boolean) | null = null;
  try { renderGL = pipeline(); } catch (e) { console.warn(e); (glFree as (() => void) | null)?.(); glFree = null; }
  surface.hidden = !renderGL;

  // ───────────────────────────────────────── playback.js: the hybrid (film-projected faces, the live guides cut by the silhouette)
  let shown = false, settle: (ok: boolean) => void = () => {};
  const ready = new Promise<boolean>((r) => { settle = r; });
  function renderHybrid(t: number, p: number) {
    if (!renderGL) { draw(t); return true; }
    if (!renderGL(t, p)) return false;
    if (p >= 0.4) return true;
    g.save(); g.translate(cx - scale * 500, cy - scale * 400); g.scale(scale, scale);
    g.globalAlpha = 1 - S(p, 0.12, 0.38);
    marks.forEach((m, i) => {
      const pct = smooth((t - m.start) / m.duration);
      if (!pct) return;
      g.setLineDash(pct === 1 ? [] : [m.length * pct, m.length + 2]); g.strokeStyle = "rgba(42,49,45," + m.opacity + ")"; g.lineWidth = m.width;
      g.stroke(guidePaths[i]);
    });
    g.setLineDash([]); g.globalCompositeOperation = "destination-out"; g.globalAlpha = 1; g.fillStyle = "black";
    g.fill(new Path2D(silhouette(t))); g.restore();
    return true;
  }
  function paint(t: number, y: number) {
    const p = travel > 0 ? clamp(y / travel) : 0, move = S(p, 0.18, 0.62), unfold = S(p, 0.52, 1), leave = S(p, 0.015, 0.36);
    tilt = S(p, 0.21, 0.49); openAmount = unfold;
    // narrow screens: the longer copy starts higher, so it rises less and fades sooner (never under the header; critic v01 #7)
    const fade = winW <= 860 ? S(p, 0.015, 0.24) : leave, lift = winW <= 860 ? 0.05 : 0.15;
    copy.style.opacity = fade ? String(1 - fade) : ""; copy.style.transform = leave ? "translateY(" + (-leave * winH * lift) + "px)" : "";
    copy.inert = leave > 0.94;
    if (button) {   // faded out: out of the tab order too (critic v01 #4)
      button.style.opacity = String(1 - S(p, 0, 0.15)); button.style.pointerEvents = p > 0.15 ? "none" : "";
      button.tabIndex = p > 0.15 ? -1 : 0; button.toggleAttribute("aria-hidden", p > 0.15);
    }
    // the pause control: while the fan stands and tilts (before the groups open over the metrics), and always while it has focus
    if (pauser && document.activeElement !== pauser) pauser.hidden = pose || p > 0.5;
    view.style.setProperty("--wash", String(move));
    // the overhead ring is as tall as it is wide: on short landscape screens it would run under the site's header (which, unlike the
    // handoff's, stays), so the centred size never makes the closed ring taller than the room between the header and the foot (critic v01 #6)
    const top = Math.min(76, winH * 0.2), bottom = Math.min(48, winH * 0.046), room = (winH - top - bottom) / 2;
    const size = Math.min(winW * 0.0011, winH * 0.00104, 1.04, room / (1.94 * unit));
    cx = mix(art.x, winW * 0.5, move);
    cy = mix(mix(art.y, winH * 0.465, move) + Math.max(0, Math.min(y, travel) + winH - pass.offsetHeight), winH - Math.min(68, winH * 0.07), S(p, 0.56, 1));
    scale = mix(art.s, size, move); span = 1;
    if (tilt > 0.95) {
      const bend = 1 - unfold, sag = (1 - cos(Math.PI * bend)) * 0.5 / Math.max(bend, 0.00001);
      const extentAt = (s: number) => mix(1.32 * unit * s, (winW - 2 * margin) * span / TAU, unfold) * sag + 0.62 * unit * s * mix(1, 0.21, unfold);
      let extent = extentAt(scale);
      if (winH < 540) {
        // short screens (phones held sideways): the hero scrolls away under the site's header while the ring opens, and the opening arc is
        // taller than the room left between the header and the next section; the whole shape (arc and fins) shrinks to that room and grows
        // back to the full width as it flattens into the strip; the header's edge wins over the foot (critic v01 #6). Desktop is untouched.
        const shift = Math.max(0, Math.min(y, travel) + winH - pass.offsetHeight), fit = (winH - shift - top - bottom) / 2;
        if (fit > 0 && extent > fit) { const k = fit / extent; scale *= k; span = k; extent = fit; }
        cy = Math.max(Math.min(cy, winH - extent - bottom), top + extent + shift);
      } else cy = Math.min(cy, winH - extent - bottom);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, winW, winH);
    if (!renderHybrid(t, p)) return;
    if (!shown) { shown = true; view.setAttribute("data-fan-ready", ""); settle(true); }
    if (unfold > 0.6) {
      g.save(); g.globalAlpha = S(unfold, 0.6, 1); g.lineWidth = 0.9;
      for (let i = 0; i <= 4; i++) {
        const x = margin + (winW - 2 * margin) * i / 4;
        g.beginPath(); g.moveTo(x, cy + unit * size * 0.16); g.lineTo(x, winH); g.strokeStyle = "#5759546b"; g.stroke();
      }
      g.restore();
    }
  }

  // ───────────────────────────────────────── buffer.js: the entrance once, then the cycle appended in sequence, forever (no seek, no reset)
  let media: Uint8Array<ArrayBuffer> | null = null, ready0 = false, source: MediaSource | null = null, sb: SourceBuffer | null = null;
  let part = 0, end = 0, native = false, url = "", received = 0, complete = false, wantNative = false;
  let film = films[films.length - 1], loopStart = Infinity, filmEnd = Infinity;
  const setSrc = (u: string) => { if (url) URL.revokeObjectURL(url); url = u; video.src = u; };
  let stopped = false;   // the visitor's Pause motion (the wave stays where it is; Play picks it up from the same frame)
  function play() {
    if (stopped) return;
    video.muted = true; video.playbackRate = 0.8 * speed;
    video.play().catch(() => {});
  }
  function initial() {
    if (ready0 || disposed) return;
    ready0 = true;
    if (visible) play();
  }
  function append() {
    if (!sb || !media || sb.updating || !source || source.readyState !== "open") return;
    if (sb.buffered.length && video.currentTime - sb.buffered.start(0) > 20) { sb.remove(0, video.currentTime - 10); return; }
    if (end - video.currentTime > 10) { initial(); return; }
    if (filmEnd === Infinity) {
      const c = filmCuts(media, received, media.length, entrance);
      loopStart = c.loopStart ?? Infinity; filmEnd = c.filmEnd ?? Infinity;
      if (complete && filmEnd === Infinity) { fallback(); return; }   // no fragment at the seam: play the file whole
    }
    if (received < (part ? filmEnd : loopStart)) { if (end) initial(); return; }   // still streaming: play the entrance; the next chunk calls again
    sb.appendBuffer(part ? media.subarray(loopStart, filmEnd) : media.subarray(0, loopStart));
    end += part ? cycle : entrance; part++;
  }
  function fallback() {
    if (native || disposed || !media) return;
    if (!complete) { wantNative = true; return; }   // a plain file needs every byte: on the last chunk
    native = true; sb = null;
    setSrc(URL.createObjectURL(new Blob([media], { type: "video/mp4" })));
    video.oncanplay = () => initial();
    video.onended = () => { video.currentTime = entrance; play(); };
  }
  function attach() {
    const MS = window.MediaSource ?? (window as unknown as { ManagedMediaSource?: typeof MediaSource }).ManagedMediaSource;
    const mime = film.type;
    if (!MS || !MS.isTypeSupported(mime)) { fallback(); return; }
    const ms = new MS(); source = ms;
    ms.addEventListener("sourceopen", () => {
      try {
        sb = ms.addSourceBuffer(mime); sb.mode = "sequence";
        sb.onupdateend = append; sb.onerror = fallback; video.ontimeupdate = append; append();
      } catch { fallback(); }
    }, { once: true });
    video.disableRemotePlayback = true; setSrc(URL.createObjectURL(ms));
  }

  // ───────────────────────────────────────── the clock (playback.js frame()): the displayed frame's media time, snapped to the film's 60 fps
  let serial = 0, stamp = 0, lastY = -1;
  function sync(_: number, meta: VideoFrameCallbackMetadata) {
    stamp = meta.mediaTime; serial++; dirty = true;
    if (!disposed) { rvfc = video.requestVideoFrameCallback(sync); wake(); }
  }
  if (!still && video.requestVideoFrameCallback) rvfc = video.requestVideoFrameCallback(sync);
  on(video, "seeked", () => { stamp = video.currentTime; serial++; dirty = true; wake(); });
  on(video, "playing", () => { dirty = true; wake(); });

  let near = true, visible = true;   // the hero near the screen (and the tab shown): the loop paints and the film plays only then
  function frame(now: number) {
    raf = 0;
    if (disposed) return;
    const dt = Math.min(0.06, (now - then) * 0.001); then = now;
    const y = scrollY - passTop;
    if (!pose && !video.requestVideoFrameCallback && video.currentTime !== stamp) { stamp = video.currentTime; serial++; dirty = true; }
    if (!pose && video.readyState >= 2 && window.VideoFrame && y < pass.offsetHeight && (!video.paused || dirty)) {
      try {
        captured = new VideoFrame(video);
        const exact = captured.timestamp / 1e6;
        if (Number.isFinite(exact) && Math.abs(exact - video.currentTime) < 0.2) {
          stamp = exact;
          if (Math.round(exact * 60) !== Math.round(clock * 60)) { serial++; dirty = true; }
        }
      } catch { captured = null; }
    }
    if (lastY !== y) { lastY = y; dirty = true; }
    if (dirty && y < pass.offsetHeight) {
      if (pose ? image || !renderGL : video.readyState >= 2 || serial) {
        clock = pose ? entrance : Math.round(stamp * 60) / 60;
        paint(clock, y);
      }
    }
    if (held || Math.abs(speed - 1) > 0.005) {
      speed += (held ? 1.6 - speed : 1 - speed) * (1 - Math.exp(-dt * 2));
      if (!held && speed < 1.005) speed = 1;
      video.playbackRate = 0.8 * speed;
    }
    if (captured) { captured.close(); captured = null; }
    dirty = false;
    // keep going while the film runs or the hold eases; otherwise the next scroll, resize or frame wakes the loop
    if (visible && (!video.paused || held || speed !== 1)) wake();
  }
  function wake() { if (!raf && !disposed) raf = requestAnimationFrame(frame); }

  // ───────────────────────────────────────── interaction.js: the scroll arrow, press-and-hold (eased release)
  if (button) on(button, "click", () => {
    const nx = parts.next();
    const top = travel
      ? passTop + travel + (winW > 1100 ? Math.max(0, Math.min(winH * 0.14, winH * 0.37 + (nx?.offsetHeight ?? 0) - winH)) : 0)
      : passTop + pass.offsetHeight;
    scrollTo({ top, behavior: reduce.matches ? "instant" : "smooth" });
  });
  // Pause motion: the film stops on its frame (the clock is its media time, so Play continues the same wave); hold, scroll and the
  // off-screen pause never restart it (critic v01 #2, as the Chain Abstraction hero's control)
  const pauseLabel = pauser?.querySelector("span") ?? null;
  if (pauser) on(pauser, "click", () => {
    stopped = !stopped;
    if (pauseLabel) pauseLabel.textContent = stopped ? "Play motion" : "Pause motion";
    if (stopped) { held = false; video.pause(); } else if (visible && ready0) play();
    dirty = true; wake();
  });
  on(pauser ?? view, "blur", () => { dirty = true; wake(); });
  // on the hero's bare background or the fan's box (the still inside it included), not on the copy or the arrow
  on(view, "pointerdown", (e) => { if (!stopped && (e.target === view || object.contains(e.target as Node))) { held = true; wake(); } });
  for (const n of ["pointerup", "pointercancel", "blur", "scroll"]) on(window, n, () => { held = false; dirty = true; wake(); }, { passive: true });
  on(window, "resize", layout);
  document.fonts?.ready.then(layout);

  // the film plays only while the hero is near the screen and the tab is shown; it resumes where it was (the wave never resets)
  const io = new IntersectionObserver(([e]) => {
    near = e.isIntersecting; visible = near && !document.hidden;
    if (pose) return;
    if (visible) { if (ready0) play(); dirty = true; wake(); } else if (!video.paused) video.pause();
  }, { rootMargin: "25% 0px 25% 0px" });
  io.observe(pass);
  off.push(() => io.disconnect());
  on(document, "visibilitychange", () => {
    visible = near && !document.hidden;
    if (pose) return;
    if (!visible) video.pause(); else if (ready0) { play(); dirty = true; wake(); }
  });

  // ───────────────────────────────────────── load: the still (reduced motion, or the film failing), else the film's bytes, then attach()
  function toStill() {
    if (disposed || pose) return;
    pose = true; video.pause();
    if (!renderGL) { dirty = true; layout(); return; }
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { if (disposed) return; image = img; video.removeAttribute("src"); video.load(); dirty = true; layout(); };
    img.onerror = () => settle(false);
    img.src = base + "still-4.webp";
  }
  // the first encode this browser can play (MSE, or a plain file where there is none); an `efficient` one (AV1) only where decoding it at the
  // film's size is smooth and power-efficient, so a laptop or phone without an AV1 decoder gets H.264 instead of a hot software decode
  async function pick(): Promise<Film> {
    const MS = window.MediaSource ?? (window as unknown as { ManagedMediaSource?: typeof MediaSource }).ManagedMediaSource;
    for (const f of films) {
      if (!(MS ? MS.isTypeSupported(f.type) : video.canPlayType(f.type))) continue;
      if (!f.efficient) return f;
      try {
        const info = await navigator.mediaCapabilities?.decodingInfo({ type: MS ? "media-source" : "file",
          video: { contentType: f.type, width: 2000, height: 1600, bitrate: 3e6, framerate: 60 } });
        if (info?.smooth && info.powerEfficient) return f;
      } catch { /* not supported: the next encode */ }
    }
    return films[films.length - 1];
  }
  const abort = new AbortController();
  if (still) {
    toStill();   // reduced motion: the composed pose at 4 s, no film (the still through the projection, or the flat drawing)
  } else {
    // streamed: the entrance is appended as soon as its bytes (to loopStart) are in, the cycle once the file is whole (critic v01 #3); a
    // response without a usable length (compressed, chunked) is read whole first
    const start = () => { video.onerror = () => { if (!native) fallback(); else toStill(); }; attach(); };
    pick()
      .then((f) => { film = f; return fetch(f.src, { signal: abort.signal }); })
      .then(async (r) => {
        if (!r.ok) throw Error(String(r.status));
        const size = Number(r.headers.get("content-length")) || 0;
        if (!r.body || !size || r.headers.get("content-encoding")) {
          const b = await r.arrayBuffer();
          if (disposed) return;
          media = new Uint8Array(b); received = media.length; complete = true; start(); return;
        }
        media = new Uint8Array(size); start();
        const reader = r.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (disposed) { reader.cancel().catch(() => {}); return; }
          if (done) break;
          if (received + value.length > size) throw Error("the film is longer than its length");
          media.set(value, received); received += value.length;
          append();
        }
        complete = true;
        if (wantNative) fallback(); else append();
      })
      .catch((e) => { if (!disposed) { console.warn(e); toStill(); } });
  }

  layout();
  wake();

  return {
    ready,
    destroy() {
      disposed = true; abort.abort();
      if (raf) cancelAnimationFrame(raf);
      if (rvfc && video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(rvfc);
      off.forEach((f) => f());
      video.ontimeupdate = video.oncanplay = video.onended = video.onerror = null;
      if (sb) { sb.onupdateend = null; sb.onerror = null; }
      video.pause(); video.removeAttribute("src"); video.load();
      if (url) URL.revokeObjectURL(url);
      if (captured) captured.close();
      glFree?.();
      copy.style.opacity = copy.style.transform = ""; copy.inert = false;
      view.removeAttribute("data-fan-ready"); view.style.removeProperty("--wash");
      if (button) { button.style.opacity = button.style.pointerEvents = ""; button.tabIndex = 0; button.removeAttribute("aria-hidden"); }
      if (pauser) { pauser.hidden = true; if (pauseLabel) pauseLabel.textContent = "Pause motion"; }
      media = null; image = null;
    },
  };
}
