// The "Linear" hero's renderer (2026-12-15, D506): Lawrence's brief on the Celestial (D503) language. Instead of orbits, seven lines in an
// isometric view. Porcelain spheres run down them, offset and each line at its own speed, with one green glass sphere among them. When the
// second wave comes in the green one is first: it slows, and the others ease up beside it, each turning green as it lines up, until one row
// moves in sync; nothing ever speeds up (v02); the first wave runs out at its own pace. Scrolling turns it graphic
// (shadows, caustics, glass and porcelain to flat vectors, as the Celestial) and merges the lines, outer pairs first, into one line; the row's
// spheres merge with them into one. Reversible with the scroll; the opening plays once per mount.
// The frame, textures, ground, timing and scroll reading are the Celestial's (./celestial-scene.ts): the same 5:4 canvas, the same three
// textures (../celestial/), the same early-flick boost, the same pause, reduced-motion, visibility and sticky handling.
export type LinearParts = {
  track: HTMLElement; hero: HTMLElement; canvas: HTMLCanvasElement; pause?: HTMLButtonElement | null; assetBase?: string;
};
export type Linear = { ready: Promise<boolean>; dispose: () => void };

export function mountLinear({ track: wrap, hero, canvas, pause = null, assetBase = "/chain-abstraction/celestial/" }: LinearParts): Linear {
  const g = canvas.getContext("2d");
  if (!g) return { ready: Promise.resolve(false), dispose: () => {} };
  wrap.setAttribute("data-ca-loading", "");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const label = pause ? (pause.querySelector("span") ?? pause) : null;
  const tau = 2 * Math.PI;
  const clamp = (x: number) => Math.max(0, Math.min(1, x)), ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const out = (x: number) => 1 - (1 - clamp(x)) ** 3;   // the entrances' long ease-out
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const load = (name: string) => { const i = new Image(); i.decoding = "async"; i.src = assetBase + name; return i; };
  const glass = load("crystal.webp"), pearl = load("porcelain-v2.webp"), light = load("caustic.webp");
  const tile = document.createElement("canvas"); tile.width = tile.height = 108;
  const bctx = tile.getContext("2d")!;

  // The ground: u runs along the lines toward the viewer (down and to the left on screen), v across them (down and to the right), h up.
  const LINES = 7, GAP = .48, U = 2.3, M = .35, LAP = 2 * (U + M), C = Math.cos(Math.PI / 6), S = .5;
  const at = (u: number, v: number, h = 0): [number, number] => [(v - u) * C, (u + v) * S - h];
  const R0 = .18;                                   // a sphere's radius; the last one standing grows to R0 + .075
  const T2 = 2.4;                                   // the second wave enters at 2.4 s (speeds below in units a second)

  // a sphere: porcelain (its row of the sprite turning with the roll), glass as it turns green, a flat vector as the scroll turns it graphic
  function sphere(x: number, y: number, r: number, roll: number, row: number, green: number, ink: number) {
    g!.save(); g!.translate(x, y);
    if (ink < 1) {
      if (green === 1) g!.drawImage(glass, -r, -r, r * 2, r * 2);
      else {
        const ph = ((roll / tau) % 1 + 1) % 1 * 16, k = Math.floor(ph), w = ph - k, n = pearl.width / 16;
        bctx.clearRect(0, 0, 108, 108); bctx.globalCompositeOperation = "lighter";
        for (let j = 0; j < 2; j++) {
          bctx.globalAlpha = (1 - green) * (j ? w : 1 - w);
          bctx.drawImage(pearl, ((k + j) % 16) * n, row * n, n, n, -1.62, -1.62, 111.24, 111.24);
        }
        bctx.globalAlpha = green; bctx.drawImage(glass, 0, 0, 108, 108);
        g!.drawImage(tile, -r, -r, 2 * r, 2 * r);
      }
    }
    if (ink > 0) {
      const a = g!.globalAlpha;
      g!.globalAlpha = a * ink;
      g!.beginPath(); g!.arc(0, 0, r, 0, tau);
      g!.fillStyle = green > .5 ? "#00db91" : "#fbfaf7"; g!.fill();
      g!.strokeStyle = green > .5 ? "#18382e" : "#85867f"; g!.lineWidth = Math.max(.011, 7 / canvas.clientWidth); g!.stroke();
      g!.globalAlpha = a;
    }
    g!.restore();
  }
  // its shadow on the ground (an iso circle: 1.225 wide, .707 deep): a tight contact pool, a soft cast pool to the right, and the glass's
  // green light and caustic once it turns
  function ground(x: number, y: number, r: number, intensity: number, green: number) {
    if (intensity <= 0) return;
    g!.save(); g!.translate(x, y); g!.scale(1.225, .707);
    function pool(dx: number, dy: number, width: number, depth: number, color: string, alpha: number) {
      g!.save(); g!.translate(dx, dy); g!.scale(width, depth);
      const b = g!.createRadialGradient(0, 0, 0, 0, 0, 1);
      b.addColorStop(0, color); b.addColorStop(.47, color + "88"); b.addColorStop(1, color + "00");
      g!.globalAlpha = intensity * alpha; g!.fillStyle = b; g!.fillRect(-1, -1, 2, 2); g!.restore();
    }
    pool(.55 * r, .05 * r, r * 2.1, r * 1.5, "#4a493d", .2);
    pool(.12 * r, 0, r * .95, r * .85, "#292b22", .5);
    if (green > 0) {
      pool(.75 * r, .1 * r, r * 1.5, r * 1.2, "#00c386", .16 * green);
      g!.globalAlpha = intensity * green; g!.drawImage(light, .75 * r - 1.6 * r, .1 * r - 1.3 * r, 3.2 * r, 2.6 * r);
    }
    g!.restore();
  }
  // the drafting layer, the Celestial's hand in iso: dashed extensions past both ends of the middle line, a dashed gate across the far end,
  // a dimension across the near end that closes as the lines merge
  function drafting(entry: number, ink: number, half: number) {
    const appearance = out(entry / 1.25);
    if (appearance <= 0) return;
    g!.save(); g!.globalAlpha = 1 - .64 * ink;
    g!.lineWidth = Math.max(.007, 5.35 / canvas.clientWidth); g!.strokeStyle = "#85867f";
    const seg = (a: [number, number], b: [number, number], t = 1) => {
      g!.beginPath(); g!.moveTo(a[0], a[1]); g!.lineTo(mix(a[0], b[0], t), mix(a[1], b[1], t)); g!.stroke();
    };
    const cross = (p: [number, number], r: number) => { seg([p[0] - r, p[1]], [p[0] + r, p[1]]); seg([p[0], p[1] - r], [p[0], p[1] + r]); };
    g!.setLineDash([.058, .063]);
    seg(at(-U - .15, 0), at(-U - .95, 0), appearance); seg(at(U + .15, 0), at(U + .8, 0), appearance);
    const gate = Math.max(half, .001) + .3;
    seg(at(-U - .3, -gate), at(-U - .3, gate), appearance);
    g!.setLineDash([]);
    cross(at(-U - .95, 0), .07 * appearance); cross(at(U + .8, 0), .07 * appearance);
    // the dimension: ticks at the outer lines, a line between them with arrowheads, fading as it closes
    const open = clamp(half / (3 * GAP) * 1.6), d = U + .5;
    if (open > 0) {
      g!.globalAlpha *= open;
      for (const side of [-1, 1]) seg(at(U + .28, side * half), at(U + .62, side * half), appearance);
      seg(at(d, -half), at(d, half), appearance);
      const head = clamp(appearance * 4 - 3), [ux, uy] = [C, S], n = Math.hypot(ux, uy);   // the line's screen direction (along v)
      for (const side of [-1, 1]) {
        const p = at(d, side * half), bx = -side * ux / n * .092, by = -side * uy / n * .092, px = -uy / n * .037, py = ux / n * .037;
        for (const s of [-1, 1]) seg(p, [p[0] + bx + s * px, p[1] + by + s * py], head);
      }
    }
    g!.restore();
  }

  // Nothing ever speeds up (Lawrence, D506 v02: "I don't like the surge in speed"). Distances run along a line from its far end (0) to LAP.
  // The first wave: porcelain on the six outer lines, each line at its own speed (two on lines 0 and 4, half a lap apart); they wrap round
  // until the second wave enters, then run out at their own pace. `at` is where each is when the second wave enters: all ahead of the green
  // sphere and faster than it, so nothing that comes in behind can reach them.
  const first = [
    { line: 0, at: 2.1, speed: 1.25 }, { line: 0, at: 2.1 - LAP / 2, speed: 1.25 }, { line: 1, at: -.6, speed: .72 }, { line: 2, at: .4, speed: 1.6 },
    { line: 4, at: 2.2, speed: 1.4 }, { line: 4, at: 2.2 - LAP / 2, speed: 1.4 }, { line: 5, at: -.2, speed: .85 }, { line: 6, at: 1, speed: 1.12 },
  ].map((s, k) => ({ line: s.line, speed: s.speed, d: (((s.at + U + M - s.speed * T2) % LAP) + LAP) % LAP, gone: false, k }));
  // The green sphere: on the middle line from the start, in at the far end at 0.4 s and slower than the first wave; when the second wave
  // enters it is first, and it slows from VG to VS, the row's speed.
  const VG = .65, VS = .38;
  const pace = (T: number) => T < T2 ? VG : mix(VG, VS, ease((T - T2 - .1) / 1.4));
  let leader = -.4 * VG;                            // its distance (negative: not in yet)
  // The second wave: one porcelain sphere on each outer line, in at the far end `enter` s after T2 at `speed`; each only slows from there,
  // easing up beside the green sphere (its gap to it closes on an ease-out over D s), and turns green as it lines up.
  const second = [
    { line: 0, enter: .2, speed: 1.6 }, { line: 1, enter: .5, speed: 1.45 }, { line: 2, enter: 0, speed: 1.75 },
    { line: 4, enter: .35, speed: 1.55 }, { line: 5, enter: .6, speed: 1.5 }, { line: 6, enter: .1, speed: 1.65 },
  ].map((s) => ({ ...s, from: -1, gap: 0, D: 1 }));
  const closing = (s: (typeof second)[number], T: number) => clamp((T - s.from) / s.D);   // 0 as it enters, 1 once in line

  // the lines' spread: 3 (seven lines) to 0 (one), in three merges, outer pairs first; a line d steps from the middle sits at min(d, spread)
  function spreadAt(p: number) {
    let level = 3;
    for (let k = 0; k < 3; k++) level -= ease((p - .365 - .193 * k) / .193);
    return level;
  }

  // the Celestial's clock: an early flick speeds the opening up (never past its end), and the scroll's effect waits until the row is aligned
  let lead = 0, boost = 0, progress = 0;
  function advance(sec: number, raw: number, dt: number) {
    const target = 2.35 * ease(raw / .26);
    boost += (target - boost) * (1 - Math.exp(-dt / .16));
    let gain = 0;
    if (sec + lead < 6.2) { gain = boost * dt; lead += gain; }
    const goal = raw * ease((sec + lead - 5.4) / .83);
    const delta = goal - progress;
    const step = delta * (1 - Math.exp(-dt / .078));
    progress += Math.abs(delta) < .0003 ? delta : Math.max(-1.6 * dt, Math.min(1.6 * dt, step));
    return dt + gain;                                // the opening's time step
  }
  function move(T: number, dT: number) {
    for (const s of first) {
      if (s.gone) continue;
      s.d += s.speed * dT;
      if (s.d >= LAP) { if (T > T2) s.gone = true; else s.d -= LAP; }
    }
    leader += pace(T) * dT;
    for (const s of second) {
      if (s.from >= 0 || T < T2 + s.enter) continue;
      // in at the far end: its gap to the green sphere closes on an ease-out (speed 2·gap/D at first, then less) from `speed` down to the row's
      s.from = T; s.gap = ((leader % LAP) + LAP) % LAP;
      s.D = Math.min(4, Math.max(1.6, 2 * s.gap / Math.max(.3, s.speed - pace(T))));
    }
  }

  type Item = { z: number; draw: () => void };
  function paint(T: number, p: number) {
    const w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio * 1.5, 2.5)), h = Math.round(w * .8);
    if (!w) return;
    if (w !== canvas.width) { canvas.width = w; canvas.height = h; }
    const scale = w / 7.78;
    g!.setTransform(scale, 0, 0, scale, w / 2 + .3 * scale, h / 2 + .12 * scale);   // right of centre: the lines' near end stays clear of the copy
    g!.clearRect(-4.3, -3.5, 8.6, 7);
    const ink = ease((p - .035) / .33), spread = spreadAt(p), merged = 3 - spread;
    const vOf = (line: number) => { const d = line - 3; return Math.sign(d) * Math.min(Math.abs(d), spread) * GAP; };
    const joinOf = (line: number) => clamp(Math.min(Math.abs(line - 3), 2) + 1 - spread);
    const r = R0 + .025 * merged;
    const fade = (u: number) => ease((u + U) / .55) * ease((U - u) / .55);
    const appearOf = (i: number) => out((T - .15 - .07 * i) / 1.1);   // how much of line i has drawn on, from the far end

    // the lines, drawn on from the far end, one after another; merged lines draw once, as the heaviest of them
    const drawn: number[] = [];
    for (let i = 0; i < LINES; i++) {
      const v = vOf(i);
      if (drawn.some((x) => Math.abs(x - v) < 1e-4)) continue;
      drawn.push(v);
      let join = 0;
      for (let j = 0; j < LINES; j++) if (Math.abs(vOf(j) - v) < 1e-4) join = Math.max(join, joinOf(j));
      const appear = appearOf(i);
      if (appear <= 0) continue;
      const a = at(-U, v), b = at(-U + 2 * U * appear, v), z = at(U, v);
      const value = Math.round(mix(135, 85, ink));
      const rgb = [mix(value, 32, join), mix(value + 2, 190, join), mix(value - 5, 135, join)].map(Math.round).join(",");
      const grad = g!.createLinearGradient(a[0], a[1], z[0], z[1]);
      grad.addColorStop(0, `rgba(${rgb},0)`); grad.addColorStop(.1, `rgb(${rgb})`); grad.addColorStop(.88, `rgb(${rgb})`); grad.addColorStop(1, `rgba(${rgb},0)`);
      g!.beginPath(); g!.moveTo(a[0], a[1]); g!.lineTo(b[0], b[1]);
      g!.lineWidth = Math.max(6.7 / canvas.clientWidth, .0115) + .013 * join; g!.lineCap = "round"; g!.strokeStyle = grad; g!.stroke();
    }

    // the spheres: the first wave, the green sphere, and the second wave lining up beside it
    const items: Item[] = [];
    const onLine = (distance: number) => -U - M + ((distance % LAP) + LAP) % LAP;   // a distance (wrapping round) to a place on the line
    // a sphere shows only on drawn line; as its line slides onto an inner one it shrinks into that line's sphere (drawn under it) and is gone
    const add = (u: number, line: number, alpha: number, roll: number, sprite: number, gr: number, size: number) => {
      const absorbed = ease(Math.abs(line - 3) - spread);
      alpha *= ease((-U + 2 * U * appearOf(line) - u) / .4) * (absorbed < .999 ? 1 : 0);
      if (alpha <= 0) return;
      const radius = size * (1 - .55 * absorbed);
      const v = vOf(line), [x, y] = at(u, v), top = at(u, v, radius);
      ground(x, y, radius, alpha * (1 - ink), gr);
      items.push({ z: u + v - absorbed, draw() { g!.globalAlpha = alpha; sphere(top[0], top[1], radius, roll, sprite, gr, ink); g!.globalAlpha = 1; } });
    };
    for (const s of first) {
      if (s.gone) continue;
      const u = -U - M + s.d, show = ease((T - .35 - .05 * s.k) / .45);
      add(u, s.line, show * fade(u), (u + U) / R0, s.line % 6, 0, R0);
    }
    if (leader >= 0) { const u = onLine(leader); add(u, 3, fade(u), (u + U) / r, 3, 1, r); }
    // half a lap behind, a second row, in sync and green from the far end (in at ~7.4 s, the first row long since in line): with the row as
    // slow as it is, one row alone leaves the lines empty for seconds as it wraps round
    if (leader >= LAP / 2) for (let i = 0; i < LINES; i++) { const u = onLine(leader - LAP / 2); add(u, i, fade(u), (u + U) / r, i % 6, 1, r); }
    for (const s of second) {
      if (s.from < 0) continue;
      const x = closing(s, T), u = onLine(leader - s.gap * (1 - x) ** 2);
      add(u, s.line, fade(u), (u + U) / r, s.line % 6, ease((x - .7) / .3), r);
    }
    drafting(T, ink, Math.max(...Array.from({ length: LINES }, (_, i) => Math.abs(vOf(i)))));
    items.sort((p1, p2) => p1.z - p2.z); items.forEach((q) => q.draw());
    hero.style.setProperty("--wash", String(ink));
  }

  let time = 0, clock = 0, last: number | null = null, frame = 0, ready = false, disposed = false, visible = true, paused = false;
  function tick(now: number) {
    const dt = last === null ? 0 : Math.min(.075, Math.max(0, (now - last) / 1000));
    last = now;
    const style = getComputedStyle(hero), pinned = style.position === "sticky", top = parseFloat(style.top) || 0;   // top < 0: pinned by its foot
    const travel = Math.max(1, wrap.offsetHeight - hero.offsetHeight);
    const raw = pinned ? Math.max(0, (top - wrap.getBoundingClientRect().top) / travel) : 0;
    time += dt;
    const dT = advance(time, raw, dt);
    clock += dT;
    move(clock, dT);
    paint(clock, progress);
    if (canvas.clientWidth) { wrap.setAttribute("data-ca-running", ""); wrap.removeAttribute("data-ca-loading"); }
    frame = requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(frame);
    last = null;
    if (disposed) return;
    const active = ready && !reduced.matches;
    if (pause) {
      if (document.activeElement !== pause) pause.hidden = !active;
      if (label) label.textContent = paused ? "Resume animation" : "Pause animation";
    }
    if (!active) wrap.removeAttribute("data-ca-running");
    if (active && visible && !document.hidden && !paused) frame = requestAnimationFrame(tick);
  }
  function toggle() { paused = !paused; update(); }
  // the hero's height as --cel-h on the track: a hero taller than the screen (short phones) pins by its foot (celestial.css)
  const sizer = new ResizeObserver(() => { if (!disposed) wrap.style.setProperty("--cel-h", hero.offsetHeight + "px"); });
  sizer.observe(hero);
  const observer = new IntersectionObserver(([record]) => { visible = record.isIntersecting; update(); });
  observer.observe(wrap);
  pause?.addEventListener("click", toggle);
  pause?.addEventListener("blur", update);
  reduced.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  const done = Promise.all([glass, pearl, light].map((img) => img.decode())).then(() => {
    if (disposed) return false;
    ready = true; update(); return true;
  }).catch((error) => {
    if (!disposed) { wrap.removeAttribute("data-ca-loading"); console.warn("Linear using still image", error); }
    return false;
  });
  function dispose() {
    if (disposed) return;
    disposed = true;
    wrap.removeAttribute("data-ca-loading");
    cancelAnimationFrame(frame);
    observer.disconnect();
    sizer.disconnect();
    wrap.style.removeProperty("--cel-h");
    reduced.removeEventListener("change", update);
    document.removeEventListener("visibilitychange", update);
    pause?.removeEventListener("click", toggle);
    pause?.removeEventListener("blur", update);
    if (pause) pause.hidden = true;
    if (label) label.textContent = "Pause animation";
    wrap.removeAttribute("data-ca-running");
    hero.style.removeProperty("--wash");
    tile.width = 0;
  }
  return { ready: done, dispose };
}
