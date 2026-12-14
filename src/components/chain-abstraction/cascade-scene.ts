// The Chain Abstraction hero (D493, 2026-12-13): the "Cascade" handoff's renderer (04_references/raw/2026-12-13-chain-abstraction-cascade-handoff,
// site/cascade.js), ported to TypeScript. The drawing, timing and scroll choreography are the handoff's, constant for constant, so the art matches its
// Preview.html and Motion.mp4; only the mount changed (critic v01 fixes in v02):
//   - the parts come in as elements (./HeroCascade.tsx finds them); the assets from /chain-abstraction/cascade/ (the eight PNGs as delivered,
//     encoded as WebP at quality 98 with lossless alpha (cwebp -q 98 -alpha_q 100 -sharp_yuv -exact, 18.4 MB to 2.5 MB; lower qualities put
//     colour steps into the ground's fine grain; the lossless set is in NEARGIT/_archive/) or, up to 800 px wide, its m/ set (each tile
//     resampled on its own to 75 %, then the same encoding, 1.3 MB); the glass sheet's tile size is read from the image, so both sets share one drawing;
//   - the pinned element is found, not assumed: the stage on wide screens, the art's own pin on portrait phones and tablets (the copy scrolls
//     away above it), none on short landscape screens (no pin: the opening and the orbit play, the scroll leaves the scene where it is);
//   - the linework's paper is the site's --paper token (the handoff's #f6f5f1 differs by one level);
//   - the pause label is written into the button's <span> (the site's ui-btn); `ready` resolves false when the art cannot run, so the caller can
//     give back the reserved scroll height.
// Canvas 2D, no dependencies. It paints only while something moves: the timed opening, the orbit (until the scroll stops it), or the 82 ms follow
// of the scroll; it stops for a hidden tab, an off-screen section and a settled frame. destroy() removes every listener and frees the canvases.

type Pt = [number, number];
export type CascadeParts = {
  root: HTMLElement; stage: HTMLElement; canvas: HTMLCanvasElement;
  /** the art's own sticky box, used where the stage is not pinned (portrait phones and tablets) */ pin?: HTMLElement | null;
  button?: HTMLButtonElement | null; assetBase?: string;
};
export type Cascade = { ready: Promise<boolean>; destroy: () => void };

export function mountCascade({ root, stage, canvas, pin = null, button = null, assetBase = "/chain-abstraction/cascade/" }: CascadeParts): Cascade {
  const gc = canvas.getContext("2d");
  if (!gc) return { ready: Promise.resolve(false), destroy() {} };
  const g: CanvasRenderingContext2D = gc;
  const label = button ? (button.querySelector("span") ?? button) : null;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const folder = new URL(assetBase, document.baseURI);
  if (!folder.pathname.endsWith("/")) folder.pathname += "/";
  let disposed = false, loaded = false, raf = 0, paused = false, last = 0;
  let opening = !reduced.matches, t = opening ? 0 : 0.32;
  const sitePaper = getComputedStyle(root).getPropertyValue("--paper").trim() || "#f6f5f1";

  // Clip the finished drafting strokes along the projected ground axes.
  // The two plates share identical lighting, grain, and camera coordinates.
  function drawGround(t: number) {
    if (t >= 0.84) { draw(plinth); return; }
    draw(blank);
    const axis = (x: number, y: number): Pt => [(x - y) * Math.SQRT1_2, 0.82 * 0.807403467 - (x + y) * Math.SQRT1_2 * 0.59];
    g.save(); g.beginPath();
    function reveal(x0: number, y0: number, x1: number, y1: number, start: number, span: number, width = 0.028) {
      const u = ease((t - start) / span);
      if (!u) return;
      const [x, y] = axis(x0, y0), [X, Y] = axis(x1, y1), d = width / Math.hypot(X - x, Y - y);
      const dx = (X - x) * u, dy = (Y - y) * u, a = (Y - y) * d, b = (x - X) * d;
      g.moveTo(x + a, y + b); g.lineTo(x + dx + a, y + dy + b); g.lineTo(x + dx - a, y + dy - b); g.lineTo(x - a, y - b); g.closePath();
    }
    for (const sign of [-1, 1]) {
      reveal(sign * 0.98, 0, sign * 3, 0, 0.36 + 0.06 * sign, 0.37);
      reveal(0, sign * 0.98, 0, sign * 3, 0.3 - 0.05 * sign, 0.38);
    }
    reveal(-1.74, 1.49, -2.51, 1.49, 0, 0.22);
    reveal(-2.39, 1.59, -2.39, -1.59, 0.14, 0.51);
    reveal(-1.74, -1.49, -2.51, -1.49, 0.44, 0.24);
    for (const sign of [-1, 1]) {
      reveal(-2.39, 1.49, -2.39 + sign * 0.11, 1.445, 0.19, 0.1, 0.012);
      reveal(-2.39, -1.49, -2.39 + sign * 0.11, -1.445, 0.61, 0.1, 0.012);
    }
    reveal(-2.26, -2.16, -2.06, -2.16, 0.59, 0.14);
    reveal(-2.16, -2.26, -2.16, -2.06, 0.68, 0.16);
    g.clip(); draw(plinth); g.restore();
  }
  const startAngle = (i: number) => -Math.PI * 0.64 + 0.27 * i;
  const sweepAt = (t: number, i: number) => ease((t - 0.73 - i * 0.075) / 0.91);

  // A camera-invisible copy of the tubes casts exactly the final shadows.
  // Project their sweeps down the softbox direction onto both receiving planes.
  const maskCanvas = document.createElement("canvas"), composite = document.createElement("canvas");
  maskCanvas.width = 320; maskCanvas.height = 256;
  const maskContext = maskCanvas.getContext("2d"), imageMask = maskContext?.createImageData(320, 256);
  const samples = new Float32Array(320 * 256 * 4);
  function buildMask() {
    const tau = 2 * Math.PI;
    for (let j = 0; j < 256; j++) for (let i = 0; i < 320; i++) {
      const X = (i + 0.5 - 160) * 7.48 / 320, Y = (j + 0.5 - 128) * 7.48 / 320;
      const h = Math.abs(X) + Math.abs(Y - 0.42) / 0.59 < 2.107 ? 0.48 : 0.78;
      const x = X - h * 3.9 / 6.8, y = (Y - 0.032296 - h * (0.807403467 + 0.59 * 2.4 / 6.8)) / 0.59;
      const r = Math.max(0, Math.min(5, (Math.hypot(x, y) - 1.44) / 0.32));
      const ring = Math.min(4, Math.floor(r)), angle = Math.atan2(y, x);
      const ptr = (j * 320 + i) * 4;
      samples[ptr] = ring; samples[ptr + 1] = ease(r - ring);
      for (let k = 0; k < 2; k++) samples[ptr + 2 + k] = ((angle - startAngle(ring + k)) / tau + 2) % 1;
    }
  }
  function drawShadows(t: number) {
    if (t <= 0.73 || !maskContext || !imageMask) return;
    const sweeps = Array.from({ length: 6 }, (_, i) => sweepAt(t, i));
    const exposure = (f: number, a: number) =>
      ease((f - a + 0.044) / 0.088) + ease((f - a - 0.956) / 0.088) + ease((f - a + 1.044) / 0.088) - ease((0.044 - a) / 0.088) - ease((1.044 - a) / 0.088);
    for (let k = 0; k < samples.length; k += 4) {
      const n = samples[k], w = samples[k + 1];
      const intensity = (1 - w) * exposure(sweeps[n], samples[k + 2]) + w * exposure(sweeps[n + 1], samples[k + 3]);
      imageMask.data[k + 3] = 255 * Math.min(1, Math.max(0, intensity)) * ease((t - 0.73) / 0.26);
    }
    maskContext.putImageData(imageMask, 0, 0);
    const w = canvas.width, h = canvas.height;
    if (composite.width !== w || composite.height !== h) { composite.width = w; composite.height = h; }
    const c = composite.getContext("2d");
    if (!c) return;
    c.globalCompositeOperation = "copy"; c.drawImage(shadow, 0, 0, w, h);
    c.globalCompositeOperation = "destination-in"; c.drawImage(maskCanvas, 0, 0, w, h);
    draw(composite);
  }

  // The opening camera projects a circle with a 0.59 aspect ratio.
  // Use exactly the same world coordinates through the ink transition.
  const inkLayer = document.createElement("canvas");
  function diagram(time: number, p: number) {
    const mix = ease((p - 0.012) / 0.24);
    if (mix === 1) { draft(g, time, p); return; }
    if (inkLayer.width !== canvas.width || inkLayer.height !== canvas.height) {
      inkLayer.width = canvas.width; inkLayer.height = canvas.height;
    }
    const ctx = inkLayer.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(g.getTransform());
    draft(ctx, time, p);
    g.save(); g.resetTransform(); g.globalAlpha = mix; g.drawImage(inkLayer, 0, 0); g.restore();
  }
  function draft(g: CanvasRenderingContext2D, time: number, p: number) {
    const ink = 1, lift = ease((p - 0.24) / 0.48), S = 0.59, C = Math.sqrt(1 - S * S);
    const tau = 2 * Math.PI, y = C * 0.04, size = 1 - 0.035 * lift;
    const pen = Math.min(0.017, Math.max(0.006, 6.5 / canvas.clientWidth));
    const paper = sitePaper, black = "#313735", dim = "#8e948e", signal = "#00dc8d";
    const poses = angles(time), green = tint(time);
    g.save(); g.translate(0, 0.14 * lift); g.scale(size, size);
    const line = (a: Pt, b: Pt, color = dim, width = pen * 0.72) => {
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.strokeStyle = color; g.lineWidth = width; g.stroke();
    };
    function arc(r: number, z: number, color: string | null, width = pen, a = 0, b = tau, fill: string | null = null) {
      g.beginPath(); g.ellipse(0, z, r, r * S, 0, a, b);
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (color) { g.strokeStyle = color; g.lineWidth = width; g.stroke(); }
    }
    function poly(points: Pt[], fill: string) {
      g.beginPath(); for (const q of points) g.lineTo(...q); g.closePath(); g.fillStyle = fill; g.fill();
      g.lineWidth = pen * 0.87; g.strokeStyle = black; g.stroke();
    }
    g.globalAlpha = ink;
    g.fillStyle = paper; g.fillRect(-4.5, -3.5, 9, 7);
    const z = C * 0.52, b = C * 0.81, r = 2.107;
    g.setLineDash([0.055, 0.05]);
    for (const d of [-1, 1]) line([-2.21, C * 0.82 + d * 2.21 * S], [2.21, C * 0.82 - d * 2.21 * S]);
    g.setLineDash([]);
    const point = (a: number, b: number): Pt => [(a - b) * 0.7071, C * 0.82 + (a + b) * 0.7071 * S];
    for (const sign of [-1, 1]) {
      line(point(-2.4, sign * 1.49), point(-1.75, sign * 1.49));
      for (const h of [-1, 1]) line(point(-2.32, 1.49 * sign), point(-2.32 + 0.067 * h, 1.49 * sign - sign * 0.12), black);
    }
    line(point(-2.32, -1.59), point(-2.32, 1.59), black);
    for (const d of [-1, 1]) {
      poly([[0, z + r * S], [r * d, z], [r * d, b], [0, b + r * S]], "#ebeae5");
      for (let i = 1; i < 36; i++) {
        const x = r * i / 36;
        line([x * d, z + (r - x) * S], [d * (x - 0.055), b + (r - x + 0.055) * S], "#b4b7b2", pen * 0.44);
      }
    }
    poly([[0, z + r * S], [r, z], [0, z - r * S], [-r, z]], paper);
    for (const d of [-1, 1]) line([-r / 2, z + d * r * S / 2], [r / 2, z - d * r * S / 2]);
    arc(1.23, z, black, pen * 0.84);
    arc(1.17, z, dim, pen * 0.6);
    // The column rises through the orbits. The upper rail arrives first.
    const rim = -C * (0.30 + 1.36 * lift), finish = ease((p - 0.81) / 0.16);
    const tracks = poses.map((angle, i) => {
      const up = ease((p - 0.225 - 0.048 * i) / 0.255);
      const join = ease((p - 0.725 - i * 0.017) / 0.157);
      const radius = (1.44 + i * 0.32) * (1 - up) + (1.52 + 0.043 * i) * up;
      const level = y + (-1.355 + 0.278 * i - y) * up;
      return { i, angle, up, join, R: radius * (1 - join) + 1.61 * join, Y: level * (1 - join) - 1.417 * join };
    });
    // Construction lines supply a fixed datum for the vertical movement.
    g.save(); g.globalAlpha = lift * 0.64;
    for (const sign of [-1, 1]) {
      const x = sign * 2.38;
      line([x, 0.48], [x, rim - 0.14]);
      for (const h of [0.42, rim]) {
        line([sign * 1.95, h], [x + sign * 0.17, h]);
        line([x - 0.067, h + 0.045], [x + 0.067, h - 0.045], black);
      }
      for (let i = 0; i < 31; i++) {
        const yy = 0.42 + (rim - 0.42) * i / 30;
        line([x, yy], [x + sign * (i % 5 === 0 ? 0.08 : 0.038), yy], dim, pen * 0.54);
      }
    }
    g.restore();
    function rail(track: (typeof tracks)[number], front: boolean) {
      const { i, R, Y, up, join, angle } = track;
      const a = front ? 0 : Math.PI, b = a + Math.PI;
      const split = 0.024 * (1 - up) + 0.012 * up;
      g.save();
      if (i !== 0) g.globalAlpha = 1 - ease((join - 0.82) / 0.18);
      arc(R, Y, paper, 2 * split + pen * 1.55, a, b);
      for (const side of [-1, 1]) arc(R + split * side, Y, black, pen * 0.86, a, b);
      if (i === 0 && finish > 0) {
        g.globalAlpha = finish; arc(R, Y, "#00b978", 0.034, a, b);
      }
      // Porcelain beads become outlined marks, then give way to a fixed register.
      const keep = 1 - ease((p - 0.21) / 0.13);
      if (keep > 0 && front === (Math.sin(angle) >= 0)) {
        const x = R * Math.cos(angle), cy = Y + R * S * Math.sin(angle);
        g.beginPath(); g.arc(x, cy, 0.124 * keep, 0, tau);
        g.fillStyle = paper; g.fill(); g.lineWidth = pen; g.strokeStyle = black; g.stroke();
        g.globalAlpha = green; g.fillStyle = signal; g.fill(); g.globalAlpha = 1;
      }
      if (front) {
        const show = ease((p - 0.28 - i * 0.048) / 0.145);
        const theta = 0.62, xx = R * Math.cos(theta), yy = Y + R * S * Math.sin(theta);
        if (show > 0) {
          g.globalAlpha *= show;
          const mark = 0.083 + 0.036 * finish;
          g.beginPath(); g.arc(xx, yy, mark, 0, tau);
          g.fillStyle = paper; g.fill(); g.lineWidth = pen; g.strokeStyle = black; g.stroke();
          g.fillStyle = signal; g.fillRect(xx - mark * 0.58, yy - mark * 0.58, mark * 1.16, mark * 1.16);
        }
      }
      g.restore();
    }
    for (const track of tracks) rail(track, false);
    // Align both the top and the foot of consecutive ray-traced glass samples.
    const sample = 24 * lift, k = Math.floor(sample);
    for (let j = 0; j < 2; j++) {
      const f = Math.min(24, k + j), weight = j ? sample - k : 1;
      if (!weight) continue;
      g.save(); g.globalAlpha = weight;
      const ratio = (1.935 + lift * 1.36 * C) / (1.935 + f / 24 * 1.36 * C);
      g.translate(0, 1.037); g.scale(1, ratio); g.translate(0, -1.037);
      const tw = layers[6].width / 5, th = layers[6].height / 5;   // 320 × 480 in the full set
      g.drawImage(layers[6], tw * (f % 5), th * Math.floor(f / 5), tw, th, -160 / 140, -310 / 140, 320 / 140, 480 / 140);
      g.restore();
    }
    for (const track of tracks) rail(track, true);
    g.restore();
  }
  const phases = [-2.53, 0.51, 2.55, -0.54, -1.55, 1.56], duration = 14;
  function ease(x: number) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  const lock = 0.27, release = 0.395;
  function tint(t: number) {
    return ease(1 + (t - lock) * duration / 0.65) * (1 - ease((t - release) * duration / 0.45));
  }
  // Blend the two lighting samples for each finish before compositing the bead.
  // Premultiplied weights sum to one, even at the atlas seam.
  const bead = document.createElement("canvas");
  bead.width = bead.height = 108;
  const blend = bead.getContext("2d");
  if (blend) blend.globalCompositeOperation = "lighter";
  function angles(t: number) {
    const rotation = 4 * Math.PI * (t + 0.075) + 1.32;
    t = (t + 0.075) % 1;
    const spread = 1 - ease(t / 0.345) + ease((t - 0.47) / 0.323);
    return phases.map((p) => rotation + p * spread);
  }
  const layers = ["center.webp", "porcelain.webp", "green.webp", "blank.webp", "slab.webp", "glass.webp", "lift.webp", "shadow.webp"].map((src) => {
    const image = new Image(); image.src = new URL(src, folder).href; return image;
  });
  const [base, sphere, emerald, blank, plinth, column, , shadow] = layers;
  function draw(img: CanvasImageSource) { g.drawImage(img, -3.74, -2.992, 7.48, 5.984); }
  function assemble(seconds: number) {
    if (seconds >= 2.1) { draw(base); return; }
    const progress = (start: number, span: number) => ease((seconds - start) / span);
    const glass = progress(0.43, 0.57);
    if (glass < 1) drawGround(seconds);
    if (glass === 1) draw(column);
    else if (glass > 0) {
      // Drop the complete glass piece, then blend in the refracted light on the plinth.
      const height = 0.74 * (1 - glass);
      g.save(); g.globalAlpha = progress(0.43, 0.24);
      g.translate(0, -height); g.beginPath();
      g.ellipse(0, -0.222, 1.079, 0.637, 0, Math.PI, 2 * Math.PI);
      g.ellipse(0, 0.397, 1.079, 0.637, 0, 0, Math.PI); g.closePath(); g.clip();
      draw(column); g.restore();
      g.save(); g.globalAlpha = progress(0.85, 0.15); draw(column); g.restore();
    }
    drawShadows(seconds);
    // The porcelain arcs sweep out from the rear of the plinth in sequence.
    for (let i = 0; i < 6; i++) {
      const sweep = sweepAt(seconds, i);
      if (!sweep) continue;
      const r = 1.44 + 0.32 * i, start = startAngle(i), end = start + Math.PI * 2 * sweep;
      g.save(); g.translate(0, +0.032296); g.scale(1, 0.59);
      g.beginPath(); g.arc(0, 0, r + 0.055, start, end);
      g.arc(0, 0, r - 0.055, end, start, true); g.closePath(); g.clip();
      g.scale(1, 1 / 0.59); g.translate(0, -0.032296); draw(base); g.restore();
    }
  }
  let scrollPhase = 0;
  function paint(u: number) {
    if (!blend) return;
    const w = Math.min(2400, Math.round(canvas.clientWidth * 2));   // 2x on every screen (the handoff's floor; 3x phones paid for it in frame rate)
    if (canvas.width !== w) { canvas.width = w; canvas.height = Math.round(w * 0.8); }
    const s = w / 7.48;
    g.setTransform(s, 0, 0, s, w / 2, canvas.height / 2);
    const seconds = opening ? Math.max(u * duration, 2.1 * scrollPhase / 0.15) : 3, green = tint(u);
    if (scrollPhase < 0.252) {
      assemble(seconds);
      const balls = angles(u).map((a, i) => {
        const r = 1.44 + 0.32 * i, x = r * Math.cos(a), y = r * 0.59 * Math.sin(a) + 0.032296;
        return { x, y, a, i, appear: ease((seconds - 1.32 - i * 0.074) / 0.32) };
      }).sort((a, b) => a.y - b.y);
      // Ground and plinth receive different penumbras from the same extended light.
      const slab = new Path2D();
      slab.moveTo(-2.107, 0.42); slab.lineTo(0, -0.823); slab.lineTo(2.107, 0.42); slab.lineTo(0, 1.663); slab.closePath();
      const mask = new Path2D();
      mask.rect(-4, -4, 8, 8);
      mask.moveTo(-2.107, 0.42); mask.lineTo(0, -0.823); mask.lineTo(2.107, 0.42); mask.lineTo(2.107, 0.654); mask.lineTo(0, 1.897); mask.lineTo(-2.107, 0.654); mask.closePath();
      const outside = new Path2D(); outside.rect(-4, -4, 8, 8);
      outside.moveTo(-1.08, -0.242); outside.ellipse(0, -0.242, 1.08, 0.637, 0, Math.PI, 2 * Math.PI);
      outside.lineTo(1.08, 0.417); outside.ellipse(0, 0.417, 1.08, 0.637, 0, 0, Math.PI); outside.closePath();
      for (const level of [0, 0.30]) {
        g.save(); g.clip(level ? slab : mask, "evenodd"); g.clip(outside, "evenodd");
        const h = 0.78 - level;
        for (const { x, y, appear } of balls) {
          g.save(); g.globalAlpha = appear; g.translate(x + h * 3.9 / 6.8, y + h * (0.8074 + 0.59 * 2.4 / 6.8));
          g.scale(0.128 + h * 0.31, (0.128 + h * 0.34) * 0.59);
          const pen = g.createRadialGradient(0, 0, 0, 0, 0, 1);
          pen.addColorStop(0, level ? "rgba(54,46,32,.115)" : "rgba(54,46,32,.066)");
          pen.addColorStop(0.45, level ? "rgba(54,46,32,.074)" : "rgba(54,46,32,.045)");
          pen.addColorStop(1, "rgba(54,46,32,0)");
          g.fillStyle = pen; g.fillRect(-1, -1, 2, 2); g.restore();
        }
        g.restore();
      }
      // Each ring has sixteen precomputed views of the porcelain under local illumination.
      for (const { x, y, a, i, appear } of balls) {
        if (!appear) continue;
        g.save();
        if (Math.sin(a) < 0) g.clip(outside, "evenodd");
        const phase = (a / (2 * Math.PI) + 2) % 1 * 16, k = Math.floor(phase);
        const size = 0.26368 * appear;
        blend.clearRect(0, 0, 108, 108);
        for (const image of [sphere, emerald]) {
          if ((image === emerald && green === 0) || (image === sphere && green === 1)) continue;
          const tile = image.width / 16;
          for (let j = 0; j < 2; j++) {
            blend.globalAlpha = (j ? phase - k : 1 - (phase - k)) * (image === emerald ? green : 1 - green);
            blend.drawImage(image, ((k + j) % 16) * tile, i * tile, tile, tile, 0, 0, 108, 108);
          }
        }
        g.drawImage(bead, x - size / 2, y - size / 2, size, size);
        if (appear < 1) { g.restore(); continue; }
        // Restore the camera-facing segment where the round tube emerges from the bead.
        const direction = Math.sign(Math.cos(a)), r = 1.44 + i * 0.32;
        if (direction) {
          g.save(); g.beginPath();
          const path = new Path2D();
          const b = a + direction * (0.127 + 0.021 * Math.sin(a) ** 2) / r;
          const dx = r * Math.cos(b), dy = r * 0.59 * Math.sin(b) + 0.032296;
          const v = Math.atan2(direction * 0.59 * Math.cos(b), -direction * Math.sin(b));
          g.translate(dx, dy); g.rotate(v);
          path.roundRect(-0.022, -0.023, 0.068, 0.046, 0.022);
          g.clip(path); g.rotate(-v); g.translate(-dx, -dy);
          g.drawImage(base, -3.74, -2.992, 7.48, 5.984); g.restore();
        }
        g.restore();
      }
    }
    if (scrollPhase > 0.012) diagram(u, scrollPhase);
    stage.style.setProperty("--wash", String(ease(scrollPhase / 0.252)));
  }

  // Read the section, never the document's total scroll range: the pinned box's travel through its track.
  function pinned(): [HTMLElement, HTMLElement] | null {
    if (getComputedStyle(stage).position === "sticky") return [root, stage];
    if (pin?.parentElement && getComputedStyle(pin).position === "sticky") return [pin.parentElement, pin];
    return null;
  }
  function position() {
    const pair = pinned();
    if (!pair) return 0;
    const [track, box] = pair;
    const style = getComputedStyle(track), top = parseFloat(getComputedStyle(box).top) || 0;
    // a sticky box stops at its track's content edge: the track's bottom padding (the phones' hold) is not travel
    // and its --cascade-rest (a fraction) is pinned track after the end, where the finished halo rests before the page moves on
    const rest = Math.min(0.5, Math.max(0, parseFloat(style.getPropertyValue("--cascade-rest")) || 0));
    const travel = Math.max(1, (track.offsetHeight - (parseFloat(style.paddingBottom) || 0) - box.offsetHeight) * (1 - rest));
    const p = Math.max(0, Math.min(1, (top - track.getBoundingClientRect().top) / travel));
    return reduced.matches ? (p < 0.22 ? 0 : p < 0.79 ? 0.68 : 1) : p;
  }
  function request() {
    if (loaded && !disposed && !raf && !document.hidden) raf = requestAnimationFrame(update);
  }
  function update(now: number) {
    raf = 0;
    if (disposed || !loaded || document.hidden || !canvas.clientWidth) return;
    const rect = root.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight) { last = 0; return; }
    const dt = last ? Math.min(80, Math.max(0, now - last)) : 0;
    const target = position();
    scrollPhase = (reduced.matches || !last || Math.abs(target - scrollPhase) < 0.0004)
      ? target : scrollPhase + (target - scrollPhase) * (1 - Math.exp(-dt / 82));
    if (scrollPhase >= 0.15) opening = false;
    // the timed opening waits until half the drawing is on screen (on phones it starts below the fold)
    const art = canvas.getBoundingClientRect(), seen = (Math.min(art.bottom, innerHeight) - Math.max(art.top, 0)) / Math.max(1, art.height);
    const waiting = opening && t === 0 && seen < 0.5;
    const orbit = !paused && !waiting && !reduced.matches && scrollPhase < 0.32;
    if (orbit) {
      t += dt / 14000 * (1 - ease((scrollPhase - 0.08) / 0.24));
      if (t >= 1) { t -= 1; opening = false; }
    }
    paint(t);
    root.setAttribute("data-cascade-ready", "");
    // the pause control shows while the motion runs and the whole drawing is on screen; a focused one stays (focus is never dropped)
    if (button && document.activeElement !== button) button.hidden = reduced.matches || scrollPhase >= 0.34 || art.bottom > innerHeight + 1 || art.top < -1;
    last = now;
    if (orbit || scrollPhase !== target) request();
  }
  function toggle() {
    paused = !paused;
    if (label) label.textContent = paused ? "Play motion" : "Pause motion";
    last = 0; request();
  }
  function preference() {
    opening = false; t = 0.32; last = 0; request();
  }
  function visibility() { last = 0; request(); }
  function blurred() { request(); }
  const resize = new ResizeObserver(request);
  function destroy() {
    disposed = true; cancelAnimationFrame(raf); resize.disconnect();
    window.removeEventListener("scroll", request);
    window.removeEventListener("resize", request);
    document.removeEventListener("visibilitychange", visibility);
    reduced.removeEventListener("change", preference);
    button?.removeEventListener("click", toggle);
    button?.removeEventListener("blur", blurred);
    root.removeAttribute("data-cascade-ready");
    stage.style.removeProperty("--wash");
    if (button) button.hidden = true;
    if (label) label.textContent = "Pause motion";
    for (const c of [canvas, bead, composite, maskCanvas, inkLayer]) c.width = 0;
  }
  const ready = Promise.all(layers.map((img) => img.decode())).then(() => {
    if (disposed || !blend || !maskContext || typeof Path2D === "undefined" || !Path2D.prototype.roundRect) return false;
    buildMask(); loaded = true;
    resize.observe(root); resize.observe(canvas); resize.observe(stage); if (pin) resize.observe(pin);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", preference);
    button?.addEventListener("click", toggle);
    button?.addEventListener("blur", blurred);
    request(); return true;
  }).catch((error) => { if (!disposed) console.warn("Cascade kept its static artwork", error); return false; });
  return { ready, destroy };
}
