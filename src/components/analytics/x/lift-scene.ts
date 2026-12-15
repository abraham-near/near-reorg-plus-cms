// The Analytics hero's engine (D497, 2026-12-13): the approved "Lift" handoff's lift.js
// (04_references/raw/2026-12-13-numbers-lift-handoff/source/lift.js), ported as is: the same projection, height table, timings and curves, so the
// live SVG stays registered to Rise.mp4 frame for frame. What changed from the demo, as its HERO-BRIEF.md asks:
//   · everything is scoped: the SVG is built inside the hero's own <svg>, its ids carry a per-mount prefix, nothing is looked up on the document;
//   · scroll is measured from the top of the hero's own track (not page zero), in stage heights; scroll and resize draw once per frame;
//   · no Replay button, no header move (the site's header gathers into its pill on its own);
//   · the masks that hide what is behind a column keep their own copies of the silhouettes (no <use> into another mask, for Safari);
//   · every listener, frame and the film are released by destroy();
//   · (critic v01) a film that has not started within 2.5 s, stalls for 2.5 s, or is overtaken by the reader's scroll gives way to the finished still;
//     the copy fades as it nears the site's header bar instead of sliding under it; under reduced motion the film is never fetched.
// Two clocks, never mixed: the film's time builds the sculpture (columns, ground drawing, trend line); scroll alone drives the ink pass and the lift.

const NS = "http://www.w3.org/2000/svg";
const R3 = Math.sqrt(3);
type Attrs = Record<string, string | number>;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };

import { pickFilm, type FilmSource } from "@/lib/media/films";

// the handoff's tables (lift.js)
const HEIGHTS = [66.8, 100.4, 83.6, 75.2, 100.4, 92, 96.2, 100.4, 163.4, 171.8, 134, 142.4, 171.8, 218, 150.8, 163.4];
// each cap keeps its own travel, acceleration and scroll interval
const TRAVEL = [118, 159, 136, 107, 171, 155, 114, 160, 126, 163, 156, 111, 153, 153, 132, 199];
const TEMPO = [-0.27, 0.42, 0.13, -0.38, 0.39, 0.11, -0.4, 0.13, -0.06, 0.45, 0.09, -0.32, 0.22, 0.42, -0.26, 0.34];
// the slower valleys: tip, guide and trend stay on one scroll curve
const PACE = [0.46, 1, 1, 0.6, 1, 1, 0.54, 1, 1, 1, 1, 0.59, 1, 1, 0.58, 1];
const LAST = 152;          // Rise.mp4: 153 frames at 60 fps, 2.55 s
const SETTLE = 4.45;       // the point finishes tracing on the held last frame
export const MOBILE_MAX = 760;

/** ease into motion, then keep a positive velocity through the viewport edge (progress above 1 is kept) */
function lift(p: number, i: number) {
  const start = 0.46 + 0.003 * i + 0.045 * Math.max(0, -TEMPO[i]);
  const x = Math.max(0, (p - start) / (1 - start));
  const ramp = 0.35 - 0.31 * TEMPO[i];
  return x < ramp ? (x * x) / (2 * ramp - ramp * ramp) : (x - ramp / 2) / (1 - ramp / 2);
}

export type LiftParts = {
  track: HTMLElement;      // the tall wrapper (210svh) the stage sticks in
  stage: HTMLElement;      // the sticky 100svh view
  copy: HTMLElement;       // the H1, lede and action
  art: HTMLElement;        // the 5:4 box: still, film and SVG
  still: HTMLImageElement; // the first frame while the film loads; the finished still on fallback
  film: HTMLVideoElement;
  svg: SVGSVGElement;
  cue: HTMLElement | null; // the jump to Core stats
  stillSrc: string;        // the finished still (reduced motion, blocked, stalled or failed playback)
  films: FilmSource[];     // Rise.mp4's encodes, best first (lib/media/films.ts): one is attached only when it will play (never under reduced motion)
  prefix: string;          // makes the SVG's ids unique
};

export function mountLift(P: LiftParts) {
  const { track, stage, copy, art, still, film, svg, cue, prefix } = P;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  // the encode to play, picked once (a few ms; play() waits for it): AV1 or HEVC where they decode in hardware at the film's size, else H.264
  let filmSrc = "";
  const picked = pickFilm(film, P.films, { width: 2400, height: 1920, framerate: 60, bitrate: 1.2e6 }).then((src) => { filmSrc = src; });
  const id = (s: string) => `${prefix}-${s}`;
  const add = <K extends keyof SVGElementTagNameMap>(parent: Element, name: K, attrs: Attrs = {}) => {
    const el = document.createElementNS(NS, name) as SVGElementTagNameMap[K];
    for (const k in attrs) el.setAttribute(k, String(attrs[k]));
    parent.append(el);
    return el;
  };

  // ------------------------------------------------------------------ the skeleton (the demo's static <svg> markup)
  svg.replaceChildren();
  const defs = add(svg, "defs");
  const clear = add(defs, "mask", { id: id("clear"), maskUnits: "userSpaceOnUse", x: -200, y: -550, width: 750, height: 800 });
  add(clear, "rect", { x: -200, y: -550, width: 750, height: 800, fill: "white" });
  add(clear, "path", { fill: "black", d: "M-74 1.5L312 -221.5L403 -169.5V-153.5L16.45 69.5L-74 17.5Z" });
  const occlusion = add(clear, "g", { fill: "black", stroke: "none" });
  const ground = add(svg, "g", { mask: `url(#${id("clear")})` });
  const model = add(add(svg, "g"), "g");
  const baseG = add(model, "g", { mask: `url(#${id("below")})` });
  const barsG = add(model, "g");
  const capsG = add(svg, "g");
  const lineG = add(svg, "g");
  const halo = add(lineG, "path", { stroke: "white", "stroke-opacity": 0.68, "stroke-width": 4.3 });
  const trendPath = add(lineG, "path", { "stroke-width": 1.8, "stroke-linecap": "round" });
  const points = add(lineG, "g");
  const nib = add(svg, "g", { stroke: "#006b4d" });
  add(nib, "circle", { r: 9, fill: "#00e595", opacity: 0.23 });
  add(nib, "circle", { r: 4.4, fill: "#00ea96" });

  function block(parent: Element, green = false) {
    const faces = (green ? ["#92f1ce", "#42d99f", "#00d889"] : ["#efeee9", "#deddd7", "#fff"]).map((fill) => add(parent, "polygon", { fill }));
    const set = (x: number, y: number, h: number, a: number, b: number, t = 1) => {
      const l = [x - a, y - a / R3], r = [x + b, y - (b * t) / R3], f = [x, y], back = [x + b - a, y - (a + b * t) / R3];
      const down = ([u, v]: number[]) => [u, v + h];
      [[l, f, down(f), down(l)], [f, r, down(r), down(f)], [l, f, r, back]].forEach((pts, j) => faces[j].setAttribute("points", pts.join(" ")));
    };
    return { faces, set };
  }

  // ------------------------------------------------------------------ the ground drawing: the renderer's isometric projection, from the slab's centre
  type Stroke = { node: SVGPathElement; start: number; duration: number; opacity: number; filled: boolean; last?: number };
  const strokes: Stroke[] = [];
  const floorPoint = (u: number, v: number) => [164.545 + 0.8660254 * (u + v), -68 + 0.5 * (u - v)];
  function trace(pts: number[][], start: number, duration: number, opacity = 0.55, width = 0.9, colour = "#3c433d", fill = "none") {
    const node = add(ground, "path", {
      d: "M" + pts.map(([u, v]) => floorPoint(u, v)).join("L"), stroke: colour, fill, "stroke-width": width, "stroke-linecap": "round",
      pathLength: 1, "stroke-dasharray": "1 1", "stroke-dashoffset": 1, opacity: 0,
    });
    strokes.push({ node, start, duration, opacity, filled: fill !== "none" });
  }
  const rail = (u: number, a: number, b: number, start: number, opacity: number) => trace([[u, a], [u, b]], start, 1.44, opacity);
  rail(78, -284, 265, 0.04, 0.68);
  rail(-78, -281, 274, 0.12, 0.55);
  rail(117, -260, 247, 0.42, 0.26);
  rail(-117, -236, 230, 0.33, 0.23);
  for (const sign of [-1, 1]) {
    const v = sign * 246;
    trace([[-143, v], [140, v]], sign === 1 ? 0.77 : 0.18, 0.82, 0.57);
    trace([[-92, sign * 258], [92, sign * 258]], 0.56, 0.65, 0.29);
    for (const u of [-78, 78]) {
      trace([[u - 10, v - 10], [u + 10, v + 10]], 0.44 + sign * 0.25, 0.3, 0.78, 1.1);
      trace([[u - 10, v + 10], [u + 10, v - 10]], 0.44 + sign * 0.25, 0.3, 0.78, 1.1);
    }
  }
  for (let i = 0; i <= 60; i++) {
    const v = -187.5 + i * 6.25, major = i % 4 === 0;
    trace([[78, v], [major ? 95 : 84, v]], 0.25 + i * 0.023, 0.19, major ? 0.82 : 0.43, major ? 1.05 : 0.76);
    if (major) {
      trace([[-78, v], [-90, v]], 0.25 + i * 0.023, 0.17, 0.55);
      trace([[117, v], [122, v]], 0.42 + i * 0.023, 0.2, 0.4);
    }
  }
  for (const [u, v] of [[117, 187.5], [-117, -187.5], [117, -187.5], [-117, 187.5]]) {
    trace([[u - 5, v - 5], [u + 5, v - 5], [u + 5, v + 5], [u - 5, v + 5], [u - 5, v - 5]], 0.72 + v * 0.002, 0.32, 1, 1, "#00704f", "#00df91");
  }
  for (let i = -14; i <= 14; i++) {
    for (const k of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const u = k * (137 + j * 20), v = i * 20;
        trace([[u, v], [u + 0.12, v]], 0.62 + i * 0.031 + j * 0.06, 0.35, 0.35 * (1 - j / 5) * (1 - Math.abs(i) / 19), 1.8);
      }
    }
  }
  function groundDraw(t: number) {
    for (const s of strokes) {
      const p = clamp((t - s.start) / s.duration);
      if (p === s.last) continue;
      s.last = p;
      s.node.style.opacity = String(s.opacity * (s.filled ? ease(p) : Math.min(1, 4 * p)));
      s.node.style.strokeDashoffset = String(1 - p);
    }
  }

  // ------------------------------------------------------------------ the plinth, the columns, their cutouts and the ink washes
  const base = block(baseG);
  base.set(16.4545, 53.5, 16, 90.0666, 386.2473);
  // depth is independent of the ink's opacity; only neighbouring columns overlap in projection. layers[0] is painted last (the nearest column)
  const layers = HEIGHTS.map(() => add(barsG, "g")).reverse();
  const bars = layers.map((layer, i) => block(layer, i >= 13));
  const cutouts = layers.slice(1).map((layer, i) => {
    const clip = add(defs, "clipPath", { id: id("edge" + i), clipPathUnits: "userSpaceOnUse" });
    layer.setAttribute("clip-path", `url(#${id("edge" + i)})`);
    return add(clip, "path", { "clip-rule": "evenodd" });
  });
  const below = add(defs, "mask", { id: id("below"), maskUnits: "userSpaceOnUse", x: -200, y: -550, width: 750, height: 800 });
  add(below, "rect", { x: -200, y: -550, width: 750, height: 800, fill: "white", stroke: "none" });
  const belowOcc = add(below, "g", { fill: "black", stroke: "none" });
  const occluders = HEIGHTS.map(() => [add(occlusion, "path"), add(belowOcc, "path")]);

  type Face = { f: SVGPolygonElement; solid?: SVGStopElement; clear?: SVGStopElement; colour?: string; url?: string; mode?: string };
  const inkFaces: Face[][] = layers.map((_, i) => bars[i].faces.map((f, j) => {
    f.setAttribute("pathLength", "1");
    f.style.strokeDasharray = "1 1";
    if (j === 2) return { f };
    const gid = id(`wash${i}-${j}`), colour = f.getAttribute("fill")!;
    const grad = add(defs, "linearGradient", { id: gid, x1: 0, x2: 0, y1: 0, y2: 1 });
    const solid = add(grad, "stop", { "stop-color": colour });
    const clr = add(grad, "stop", { "stop-color": colour, "stop-opacity": 0 });
    const url = `url(#${gid})`;
    f.setAttribute("fill", url);
    return { f, solid, clear: clr, colour, url, mode: url };
  }));
  for (const f of base.faces) { f.setAttribute("pathLength", "1"); f.style.strokeDasharray = "1 1"; }

  let previousInk = -1;
  function inkPass(p: number, coords: number[][]) {
    const k = clamp(p / 0.455);
    if (k === previousInk && (k === 0 || k === 1)) return;
    previousInk = k;
    // a small green point carries the drawing across the chart; the eye lingers at the two tall steps
    const cursor = 20 * (0.24 * k + 0.76 * ease(k)) - 0.7;
    const pos = clamp(cursor / 15) * 15, idx = Math.min(14, Math.floor(pos)), u = pos - idx;
    const [x, y] = coords[idx].map((v, j) => v + (coords[idx + 1][j] - v) * u);
    nib.setAttribute("transform", `translate(${x} ${y})`);
    nib.style.opacity = String(ease((cursor + 0.65) / 0.8) * (1 - ease((cursor - 15) / 1.4)));
    inkFaces.forEach((faces, i) => {
      const a = cursor - i;
      for (let j = 0; j < 3; j++) {
        const face = faces[j];
        const outline = ease((a + 0.45) / (j === 2 ? 0.94 : 2.55));
        face.f.style.strokeOpacity = String(clamp(outline * 6));
        face.f.style.strokeDashoffset = String(1 - outline);
        if (j === 2) { face.f.style.fillOpacity = String(ease((a + 0.1) / 1.25)); continue; }
        // the walls fill downwards: a moving boundary in each wall's gradient; the top inks first
        const v = (a - (j ? 0.9 : 0.44)) / (i >= 13 ? 3.15 : 2.75);
        face.f.style.fillOpacity = String(clamp(v * 8));
        const mode = v >= 1 ? face.colour! : face.url!;
        if (mode !== face.mode) { face.f.setAttribute("fill", mode); face.mode = mode; }
        face.solid!.setAttribute("offset", String(clamp(v * 1.26 - 0.26)));
        face.clear!.setAttribute("offset", String(clamp(v * 1.26)));
      }
    });
    for (const f of base.faces) {
      const l = ease((k - 0.76) / 0.23);
      f.style.strokeDashoffset = String(1 - l);
      f.style.strokeOpacity = String(clamp(l * 4));
      f.style.fillOpacity = String(ease((k - 0.94) / 0.06));
    }
  }

  // ------------------------------------------------------------------ the caps (they lift off), the points and the trend line
  const caps = HEIGHTS.map(() => {
    const g = add(capsG, "g");
    const guide = add(g, "path", { "stroke-dasharray": "3 3", stroke: "#52675d", opacity: 0.72, "stroke-width": 0.85 });
    return { g, guide, face: block(g, true) };
  }).reverse();
  const dots = HEIGHTS.map(() => add(points, "circle", { r: 2.75, fill: "#222522", stroke: "#fff", "stroke-width": 0.75 }));
  const pulse = add(points, "circle", { r: 6, stroke: "#008859", "stroke-width": 1.4 });
  const tip = add(points, "circle", { r: 5.3, fill: "#00ee9a", "stroke-width": 1.5 });
  const place = (node: SVGCircleElement, x: number, y: number) => { node.setAttribute("cx", String(x)); node.setAttribute("cy", String(y)); };

  // ------------------------------------------------------------------ one frame
  let time = 0, lastFrame = -1, fallback = false, dead = false;
  function draw(t: number) {
    if (dead) return;
    const mobile = innerWidth <= MOBILE_MAX, vh = stage.offsetHeight || innerHeight;
    // distance from the top of the hero's own track, in stage heights
    const stageTop = stage.getBoundingClientRect().top, copyTop = copy.offsetTop;
    const distance = reduce.matches ? 0 : Math.max(0, -track.getBoundingClientRect().top / vh);
    const p = distance < 0.69 ? distance / 1.5 : 0.46 + ((distance - 0.69) * 0.54) / 0.41;
    if (p > 2.36 && lastFrame === LAST) return;   // everything has left the view
    const light = 1 - ease((p - 0.405) / 0.05);
    still.style.opacity = fallback ? String(light) : still.dataset.loading !== undefined ? String(light) : "0";
    film.style.opacity = fallback ? "0" : String(light);
    groundDraw(t);
    const shift = ease(p), aw = art.offsetWidth || 1;
    const mobileTravel = mobile ? Math.max(0, p - 0.78) * ease((p - 0.78) / 0.29) * vh * 0.34 * 700 / aw : 0;
    const scale = mobile ? 1 : Math.min(1, (vh * 0.83) / aw);
    art.style.transform = `translate(-50%,-50%) scale(${1 - (1 - scale) * shift})`;
    art.style.top = `${(mobile ? 74 : 55) - 3 * shift}%`;
    const leave = mobile ? ease((p - 0.72) / 0.55) : 0;
    const lift_svh = -shift * (mobile ? Math.min(12, 4 + 4800 / vh) : 5) - leave * 36;
    copy.style.transform = `translateY(${lift_svh}svh)`;
    // the site's header bar stays on screen (the demo's left): the copy fades out as it reaches the bar, never slides under it
    const bar = 64, under = clamp((stageTop + copyTop + (lift_svh * vh) / 100 - bar) / 30);   // gone by the bar's edge; at rest the copy sits ≥ 94 px down
    copy.style.opacity = String((1 - leave) * under);
    copy.inert = leave > 0.95 || under < 0.05;
    if (cue) { const o = 1 - ease(p * 3); cue.style.opacity = String(o); cue.style.visibility = o < 0.02 ? "hidden" : ""; }
    const progress = 15 * ease((t - 0.63) / 2.15);
    const frame = Math.min(LAST, Math.floor(t * 60 + 1e-4));
    const coords: number[][] = [];
    HEIGHTS.forEach((h, i) => {
      const x = 2.165 + i * 21.650635, y = 9.75 - 12.5 * i;
      const rise = ease((Math.floor(t * 60 + 1e-4) / 60 - 0.1 - i * 0.105) / 0.83);
      const H = h * rise;
      if (lastFrame !== frame) {
        bars[i].set(x, y - H + 10, H, 17.3205, 17.3205);
        const silhouette = `M${x},${y - H - 10}l17.3205 10v${H}l-17.3205 10 -17.3205 -10v${-H}Z`;
        occluders[i][0].setAttribute("d", silhouette);
        occluders[i][1].setAttribute("d", silhouette);
        if (cutouts[i]) cutouts[i].setAttribute("d", "M-200 -550H550V250H-200Z" + silhouette);
      }
      const cap = caps[i], gap = (TRAVEL[i] * (mobile ? 0.875 : 1) * lift(p, i) + mobileTravel) * PACE[i] * rise;
      let top = y - H;
      cap.g.style.opacity = String(ease(gap / 10));
      cap.guide.style.opacity = String(0.72 * (1 - ease((p - 1.08) / 0.72)));
      cap.guide.setAttribute("d", `M${x} ${top}v${-gap}`);
      cap.face.set(x, top - gap + 10, Math.min(6, gap), 17.3205, 17.3205);
      top -= gap;
      coords.push([x, top]);
      place(dots[i], x, top);
      dots[i].style.opacity = String(clamp((progress - i) * 4));
    });
    inkPass(p, coords);
    lastFrame = frame;
    const n = Math.min(14, Math.floor(progress)), f = progress - n;
    const end = coords[n].map((v, j) => v + (coords[n + 1][j] - v) * f);
    const d = "M" + coords.slice(0, n + 1).concat([end]).join("L");
    halo.setAttribute("d", d);
    trendPath.setAttribute("d", d);
    lineG.style.opacity = String(ease((t - 0.58) / 0.15));
    place(tip, end[0], end[1]);
    place(pulse, end[0], end[1]);
    const beat = Math.min(t * 1.12, 4.999) % 1;
    pulse.setAttribute("r", String(reduce.matches ? 10 : 7 + beat * 14));
    pulse.style.opacity = String(reduce.matches ? 0.6 : 1 - beat);
  }

  // ------------------------------------------------------------------ the film's clock
  let raf = 0, endedAt = 0, queued = 0, lastT = -1, lastMove = 0, prevNow = 0;
  const STALL = 2500;   // ms without the film moving (not started, or stalled mid-way) before the still takes over
  const unstarted = () => !fallback && !endedAt && film.currentTime < 0.05;
  function tick(now: number) {
    if (dead) return;
    if (film.ended && !endedAt) endedAt = now;
    if (!endedAt) {
      // a hidden tab pauses frames (and often the film): a long gap between frames restarts the watch rather than tripping it
      if (film.currentTime !== lastT || now - prevNow > 250) { lastT = film.currentTime; lastMove = now; }
      else if (now - lastMove > STALL) { finish(true); return; }
    }
    prevNow = now;
    time = endedAt ? 2.55 + (now - endedAt) / 1000 : film.currentTime;
    draw(time);
    raf = time < SETTLE ? requestAnimationFrame(tick) : 0;
  }
  function finish(stalled: unknown = false) {
    if (dead) return;
    cancelAnimationFrame(raf); raf = 0;
    film.pause();
    if (stalled === true || reduce.matches) { film.removeAttribute("src"); film.load(); }   // stop fetching what will not play
    fallback = true; time = 5;
    delete still.dataset.loading;
    if (!still.currentSrc.endsWith(P.stillSrc)) still.src = P.stillSrc;
    stage.setAttribute("data-lift", "still");
    draw(time);
  }
  function play() {
    cancelAnimationFrame(raf); raf = 0;
    if (reduce.matches) { finish(); return; }
    if (!filmSrc) { void picked.then(() => { if (!dead) play(); }); return; }
    if (!film.getAttribute("src")) { film.src = filmSrc; still.dataset.loading = ""; }
    else if (film.error) { finish(); return; }
    if (fallback) { still.src = still0; still.dataset.loading = ""; }
    fallback = false; endedAt = 0; time = 0; lastT = -1; lastMove = prevNow = performance.now();
    stage.setAttribute("data-lift", "film");
    try { film.currentTime = 0; } catch { /* not loaded yet */ }
    draw(0);
    film.play().catch(() => finish(true));   // refused (autoplay blocked, low-power mode): no point fetching the rest
    raf = requestAnimationFrame(tick);
  }
  // the first frame's still covers the box until the film has a frame to show
  const shown = () => { delete still.dataset.loading; if (!raf) draw(time); };
  const onScroll = () => {
    // the reader has scrolled on before the film could start: show the finished sculpture rather than an empty plinth being inked
    if (raf && unstarted() && -track.getBoundingClientRect().top > 0.05 * (stage.offsetHeight || innerHeight)) { finish(true); return; }
    if (!queued && !raf) queued = requestAnimationFrame(() => { queued = 0; draw(time); });
  };
  film.addEventListener("loadeddata", shown);
  film.addEventListener("error", finish);
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  reduce.addEventListener("change", play);
  const still0 = still.getAttribute("src")!;
  still.dataset.loading = "";
  if (film.readyState >= 2) delete still.dataset.loading;
  play();

  return () => {
    dead = true;
    cancelAnimationFrame(raf); cancelAnimationFrame(queued);
    film.removeEventListener("loadeddata", shown);
    film.removeEventListener("error", finish);
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", onScroll);
    reduce.removeEventListener("change", play);
    film.pause();
    film.removeAttribute("src"); film.load();   // release the media
    svg.replaceChildren();
    still.src = still0; still.style.opacity = ""; delete still.dataset.loading;   // a route back starts clean (critic v01 #4)
    stage.removeAttribute("data-lift");
    for (const el of [art, copy]) { el.style.transform = ""; el.style.top = ""; el.style.opacity = ""; }
    copy.inert = false;
  };
}
