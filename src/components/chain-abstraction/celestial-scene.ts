// The "Celestial" hero's renderer (2026-12-14): the handoff's source/celestial.js (04_references/raw/2026-12-14-chain-abstraction-celestial-handoff,
// HERO-BRIEF.md), ported to TypeScript with its drawing, constants, timing and scroll easing unchanged. Six tilted orbits fade in and settle into
// one plane, their porcelain beads turn to the centre's emerald glass and line up; scrolling dissolves shadows, caustics and glass into flat
// vectors and merges the paths outer to inner into one orbit that keeps expanding as the hero leaves. Only the mount changed:
//   - the parts come in as elements (./HeroCelestial.tsx), the three textures from `assetBase` (the PNGs as lossless WebP, every pixel identical);
//   - the pause label is written into the button's <span> (the site's ui-btn) and the button keeps focus while it is focused;
//   - the scroll is read only while the hero is pinned (sticky): where nothing pins (short landscape screens) the scene stays at the top; a hero
//     taller than the screen (short phones) pins by its foot, its negative sticky top counted out of the travel;
//   - `ready` resolves false when the textures fail, so the caller can show the still and give the scroll height back.
export type CelestialParts = {
  track: HTMLElement; hero: HTMLElement; canvas: HTMLCanvasElement; pause?: HTMLButtonElement | null; assetBase?: string;
};
export type Celestial = { ready: Promise<boolean>; dispose: () => void };

export function mountCelestial({ track: wrap, hero, canvas, pause = null, assetBase = "/chain-abstraction/celestial/" }: CelestialParts): Celestial {
  const g = canvas.getContext("2d");
  if (!g) return { ready: Promise.resolve(false), dispose: () => {} };
  wrap.setAttribute("data-ca-loading", "");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const label = pause ? (pause.querySelector("span") ?? pause) : null;
  const tau = 2 * Math.PI, cos = Math.cos, sin = Math.sin;
  const clamp = (x: number) => Math.max(0, Math.min(1, x)), ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const tilts = [-.17, .74, -.59, .12, -.39, .50], ratios = [.69, .44, .56, .36, .54, .52];
  const phase = [3.29 - tau, .39, 5.5 - tau, 5.92 - tau, 2.29, 3.62 - tau], sizes = [.166, .194, .227, .15, .138, .204];
  const load = (name: string) => { const i = new Image(); i.decoding = "async"; i.src = assetBase + name; return i; };
  const glass = load("crystal.webp"), pearl = load("porcelain-v2.webp"), light = load("caustic.webp");
  const tile = document.createElement("canvas"); tile.width = tile.height = 108;
  const bctx = tile.getContext("2d")!;

  function sphere(x: number, y: number, r: number, angle: number, i: number, green: number, ink: number) {
    g!.save(); g!.translate(x, y);
    const core = i === -1;
    if (ink < 1) {
      if (green === 1) g!.drawImage(glass, -r, -r, r * 2, r * 2);
      else {
        const ph = ((angle / tau) % 1 + 1) % 1 * 16, k = Math.floor(ph), u = ph - k, n = pearl.width / 16;
        bctx.clearRect(0, 0, 108, 108); bctx.globalCompositeOperation = "lighter";
        for (let j = 0; j < 2; j++) {
          bctx.globalAlpha = (1 - green) * (j ? u : 1 - u);
          bctx.drawImage(pearl, ((k + j) % 16) * n, i * n, n, n, -1.62, -1.62, 111.24, 111.24);
        }
        bctx.globalAlpha = green; bctx.drawImage(glass, 0, 0, 108, 108);
        g!.drawImage(tile, -r, -r, 2 * r, 2 * r);
      }
    }
    if (ink > 0) {
      g!.globalAlpha = ink;
      g!.beginPath(); g!.arc(0, 0, r, 0, tau);
      g!.fillStyle = "#00db91"; g!.fill();
      g!.strokeStyle = "#18382e"; g!.lineWidth = Math.max(.011, 7 / canvas.clientWidth); g!.stroke();
      if (core) {
        g!.beginPath(); g!.ellipse(0, 0, r, .58 * r, 0, 0, tau); g!.stroke();
        g!.beginPath(); g!.ellipse(0, 0, .58 * r, r, 0, 0, tau); g!.stroke();
      }
    }
    g!.restore();
  }
  function ground(x: number, y: number, z: number, r: number, intensity: number, green: number) {
    if (intensity <= 0) return;
    const S = .58, C = Math.sqrt(1 - S * S), height = 2.47 - C * y + S * z;
    g!.save(); g!.translate(x, C * 2.47 + S * (S * y + C * z)); g!.scale(1, S);
    function pool(dx: number, dy: number, width: number, depth: number, color: string, alpha: number) {
      g!.save(); g!.translate(dx, dy); g!.scale(width, depth);
      const b = g!.createRadialGradient(0, 0, 0, 0, 0, 1);
      b.addColorStop(0, color); b.addColorStop(.47, color + "88"); b.addColorStop(1, color + "00");
      g!.globalAlpha = intensity * alpha; g!.fillStyle = b; g!.fillRect(-1, -1, 2, 2); g!.restore();
    }
    const u = .34 * height, v = -.18 * height;
    pool(0, 0, r + height * .65, r + height * .65, "#4a493d", .13 * r / .81);
    pool(u, v, r * 1.28 + .10 * height, r * 1.11 + .10 * height, "#292b22", .43);
    if (green > 0) {
      pool(u, v, r * 1.32, r * 1.22, "#00c386", .14 * green);
      g!.globalAlpha = intensity * green; g!.drawImage(light, u - 1.8 * r, v - 1.5 * r, 3.6 * r, 3 * r);
    }
    g!.restore();
  }
  function drafting(entry: number, ink: number) {
    const appearance = ease(entry / 1.25);
    const width = Math.max(.007, 5.35 / canvas.clientWidth);
    g!.save(); g!.globalAlpha = 1 - .64 * ink;
    g!.lineWidth = width; g!.strokeStyle = "#85867f";
    function line(x: number, y: number, X: number, Y: number, t = 1) {
      g!.beginPath(); g!.moveTo(x, y); g!.lineTo(mix(x, X, t), mix(y, Y, t)); g!.stroke();
    }
    function cross(x: number, y: number, r: number) { line(x - r, y, x + r, y); line(x, y - r, x, y + r); }
    const z = 2.13;
    g!.setLineDash([.058, .063]);
    for (const d of [-1, 1]) { line(0, z, 2.23 * d, z - .74, appearance); line(0, z, 1.29 * d, z + .43, appearance); }
    line(0, z, 0, -2.32, appearance);
    g!.setLineDash([]);
    cross(0, z, .09 * appearance); cross(0, -2.32, .07 * appearance);
    const L = -1.16, R = 1.16, baseline = 2.69;
    for (const d of [-1, 1]) { line(R * d, 2.41, R * d, 2.79, appearance); cross(d * 2.23, z - .74, .063 * appearance); }
    line(L, baseline, R, baseline, appearance);
    for (const d of [-1, 1]) {
      const head = clamp(appearance * 4 - (d === 1 ? 3 : 0));
      for (const s of [-1, 1]) line(R * d, baseline, (R - .092) * d, baseline + s * .037, head);
    }
    g!.restore();
  }

  // Each outer path is absorbed by its neighbour before that pair moves again; the whole set moves outward meanwhile, at a speed matched
  // across the last merge and the sticky boundary.
  type Path = { r: number; weight: number } | null;
  function paths(p: number): Path[] {
    const t = clamp((p - .365) / .579);
    const expansion = 1.57, exitGrowth = .56;
    const rate = 1.6 * expansion / (.579 * exitGrowth);
    const growth = expansion * t * t * (1.4 - .4 * t) + exitGrowth * (1 - Math.exp(-rate * Math.max(0, p - .944)));
    const result: Path[] = [1.39, 1.71, 2.03, 2.35, 2.67, 2.99].map((r) => ({ r: r + growth, weight: 0 }));
    for (let k = 0; k < 5; k++) {
      const i = 5 - k, u = ease((p - .365 - .116 * k) / .115);
      if (u === 1) { result[i] = null; result[i - 1]!.weight = 1; continue; }
      if (u > 0) {
        const target = result[i - 1]!.r;
        result[i]!.r = mix(result[i]!.r, target, u);
        result[i]!.weight = Math.max(u, result[i]!.weight);
        result[i - 1]!.weight = ease((u - .4) / .6);
      }
      break;
    }
    return result;
  }
  // Build speed over 80% of the tilt, then briefly decelerate into the shared plane.
  function settlePlane(t: number) { const u = clamp(t); return u < .8 ? u * u / .8 : 1 - (1 - u) ** 2 / .2; }
  // Integrate extra time so scroll changes velocity without jumping the pose. Only a fresh mount restarts the alignment: scroll can advance it,
  // never undo it.
  let lead = 0, boost = 0, progress = 0;
  function advance(sec: number, raw: number, dt: number) {
    const target = 2.35 * ease(raw / .26);
    boost += (target - boost) * (1 - Math.exp(-dt / .16));
    if (sec + lead < 4.1) lead += boost * dt;
    // Allow a fast flick to finish the alignment before the cascade catches up.
    const goal = raw * ease((sec + lead - 3.25) / .83);
    const delta = goal - progress;
    const step = delta * (1 - Math.exp(-dt / .078));
    progress += Math.abs(delta) < .0003 ? delta : Math.max(-1.6 * dt, Math.min(1.6 * dt, step));
  }
  function orbitState(sec: number) {
    const aligned = sec + lead, beat = aligned + .15;
    const orbitClock = sec + 1.7 * ease(beat / 3.75);
    const flat = settlePlane((aligned - .1) / 2.6);
    const synced = ease((beat - .32) / 3.43);
    const green = ease((beat - 3.1) / .65);
    return { orbitClock, flat, synced, green };
  }
  type Item = { z: number; draw: () => void };
  function paint(sec: number, p: number) {
    const entry = sec + lead;
    const w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio * 1.5, 2.5)), h = Math.round(w * .8);
    if (!w) return;
    if (w !== canvas.width) { canvas.width = w; canvas.height = h; }
    const scale = w / 7.78;
    g!.setTransform(scale, 0, 0, scale, w / 2, h / 2 - .155 * scale);
    g!.clearRect(-4, -3, 8, 6.5);
    const ink = ease((p - .035) / .33), pathsNow = paths(p);
    const { orbitClock, flat, synced, green } = orbitState(sec);
    const items: Item[] = [];
    ground(0, 0, 0, .81, 1 - ink, 1);
    items.push({ z: 0, draw() { sphere(0, 0, .81, 0, -1, 1, ink); } });
    for (let i = 0; i < 6; i++) {
      const path = pathsNow[i];
      if (!path) continue;
      const join = path.weight;
      const age = entry - .085 * i;
      if (age <= 0) continue;
      const ringAlpha = ease(age / 1.04), opacity = ease(age / .32);
      const tilt = tilts[i] * (1 - flat), ratio = mix(ratios[i], .58, flat), zFactor = Math.sqrt(1 - ratio * ratio), r = path.r;
      const co = cos(tilt), si = sin(tilt);
      const pt = (a: number): [number, number, number] => { const x = r * cos(a), b = r * sin(a); return [x * co - b * ratio * si, -(x * si + b * ratio * co), -b * zFactor]; };
      const a = orbitClock * tau / 5.4 + phase[i] * (1 - synced);
      const [x, y, z] = pt(a), size = mix(mix(sizes[i], .136, flat), .148, join);
      ground(x, y, z, size, opacity * (1 - ink) * .38, green);
      const N = 192;
      // Fade the entire circumference, with overlapping starts 85 ms apart.
      for (let j = 0; j < N; j++) {
        const start = tau * j / N, end = tau * (j + 1) / N, A = pt(start), B = pt(end), M = pt((start + end) * .5);
        const value = Math.round(mix(135, 85, ink));
        // Keep the bead over its own path even at a tangent.
        const under = Math.hypot(M[0] - x, M[1] - y, M[2] - z) < size + r * tau / N;
        items.push({ z: under ? Math.min(z, M[2]) : M[2], draw() {
          g!.globalAlpha = ringAlpha; g!.beginPath(); g!.moveTo(A[0], A[1]);
          g!.quadraticCurveTo(2 * M[0] - (A[0] + B[0]) * .5, 2 * M[1] - (A[1] + B[1]) * .5, B[0], B[1]);
          g!.lineWidth = Math.max(6.7 / canvas.clientWidth, .0115) + .013 * join; g!.lineCap = "round";
          g!.strokeStyle = "rgb(" + [mix(value, 32, join), mix(value + 2, 190, join), mix(value - 5, 135, join)].join(",") + ")"; g!.stroke(); g!.globalAlpha = 1;
        } });
      }
      items.push({ z: z + size, draw() { g!.globalAlpha = opacity; sphere(x, y, size, a, i, green, ink); g!.globalAlpha = 1; } });
    }
    drafting(entry, ink);
    items.sort((p1, p2) => p1.z - p2.z); items.forEach((q) => q.draw());
    hero.style.setProperty("--wash", String(ink));
  }

  let time = 0, last: number | null = null, frame = 0, ready = false, disposed = false, visible = true, paused = false;
  function tick(now: number) {
    const dt = last === null ? 0 : Math.min(.075, Math.max(0, (now - last) / 1000));
    last = now;
    const style = getComputedStyle(hero), pinned = style.position === "sticky", top = parseFloat(style.top) || 0;   // top < 0: pinned by its foot
    const travel = Math.max(1, wrap.offsetHeight - hero.offsetHeight);
    const raw = pinned ? Math.max(0, (top - wrap.getBoundingClientRect().top) / travel) : 0;
    time += dt;
    advance(time, raw, dt);
    paint(time, progress);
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
    if (!disposed) { wrap.removeAttribute("data-ca-loading"); console.warn("Celestial using still image", error); }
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
