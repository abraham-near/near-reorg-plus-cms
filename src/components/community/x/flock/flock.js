// NEAR Community · Flock II / Slipstream. One independent simulation per hero.
// Mount after rendering the live hero copy. Call the returned function on unmount.
export function mountFlock(track) {
  const $ = (selector) => track.querySelector(selector);
  const paper = $("[data-paper]"),
    flockCanvas = $("[data-flock]"),
    tree = $("[data-tree]");
  const ctx = flockCanvas.getContext("2d"),
    stage = $(".ui-hero"),
    copy = $(".ui-hero__text");
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const saved = {
    opacity: copy.style.opacity,
    transform: copy.style.transform,
    inert: copy.inert,
  };
  if (!ctx || !paper.getContext("2d")) return () => {};
  let disposed = false;
  let W,
    H,
    M,
    S,
    X,
    Y,
    last = -1,
    dist,
    root;
  const mix = (a, b, t) => a + (b - a) * t,
    cl = (t) => Math.min(1, Math.max(0, t)),
    smooth = (t) => cl(t) ** 2 * (3 - 2 * cl(t)),
    ease = (a, b, t) => smooth((t - a) / (b - a)),
    pi = Math.PI,
    TAU = 2 * pi;
  let seed = 551;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const flock = [
    [1.061, -0.092, 0.211],
    [0.91, -0.02, 0.135],
    [0.778, 0.046, 0.098],
    [1.018, 0.069, 0.106],
    [0.85, 0.143, 0.175],
    [0.654, 0.108, 0.14],
    [0.99, 0.212, 0.091],
    [0.775, 0.248, 0.108],
    [1.128, 0.035, 0.086],
    [0.59, 0.195, 0.14],
    [0.74, -0.085, 0.088],
    [0.57, 0.016, 0.063],
  ];
  while (flock.length < 43) {
    let x = 0.49 + rand() * 0.69,
      y = (1 - x) * 0.69 - 0.158 + rand() * 0.42,
      s = 0.028 + 0.047 * rand();
    if (
      y < -0.17 ||
      y > 0.45 ||
      flock.some(([a, b, c]) => Math.hypot(a - x, b - y) < 0.43 * (c + s))
    )
      continue;
    flock.push([x, y, s]);
  }
  const birds = flock.map(([x, y, s], i) => ({
    x,
    y,
    s,
    i,
    r: rand(),
    t: rand(),
    phase: rand() * TAU,
    accent: i < 4 || i === 17 || i === 26,
  }));
  function resize() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    M = matchMedia("(max-width:920px) and (orientation:portrait)").matches;
    const d = Math.min(devicePixelRatio, 1.5);
    paper.width = W * d;
    paper.height = H * d;
    paper.getContext("2d").setTransform(d, 0, 0, d, 0, 0);
    ctx.canvas.width = W * d;
    ctx.canvas.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    root = M ? copy.offsetTop + copy.offsetHeight : 0;
    S = M
      ? Math.min(W * 0.79, Math.max(90, (H * 0.956 - root) / 1.2))
      : Math.min(W * 0.384, H * 0.611);
    X = (M ? W * 0.49 : W * 0.749) - S * 0.596;
    Y = (M ? mix(root, 0.956 * H, 0.5) : 0.516 * H) - S * 0.36;
    tree.style.width = S + "px";
    dist = track.offsetHeight - H;
    simulate();
    last = -1;
  }
  function line(points, color, width = 1, dash = []) {
    ctx.beginPath();
    for (let j = 0; j < points.length; j++)
      ctx[j ? "lineTo" : "moveTo"](...points[j]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function tone(a, b, t) {
    return (
      "rgb(" + a.map((v, k) => Math.round(mix(v, b[k], t))).join(",") + ")"
    );
  }
  // Each wing rotates around a longitudinal crease. Camera projects depth into the page.
  // Neck reach, head height, tail reach, wing length, sweep, elbow, fork, tip rake.
  const patterns = [
    [0.31, -0.19, 0.53, 0.66, -0.39, 0.21, 0.05, 0.02], // crane
    [0.2, -0.06, 0.55, 0.59, -0.28, 0.32, 0.22, 0.15], // split tail
    [0.13, -0.08, 0.39, 0.81, -0.5, 0.19, 0.02, 0.24], // swift
    [0.36, -0.27, 0.4, 0.54, -0.12, 0.27, 0.02, -0.08], // high neck
    [0.17, -0.11, 0.48, 0.47, -0.36, 0.42, 0.11, 0.13], // fan
    [0.27, -0.03, 0.69, 0.55, -0.22, 0.2, 0.19, 0.03], // streamer
    [0.22, -0.14, 0.38, 0.72, -0.24, 0.35, 0.04, 0.19], // broad wing
  ];
  function crane(x, y, size, angle, wing, bank, green, ink, kind, flex) {
    if (size < 0.5) return;
    const [reach, high, tail, len, sweep, chord, fork, rake] = patterns[kind];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    ctx.lineJoin = "round";
    const a = [-0.21, 0.024],
      b = [0.1, -0.01],
      breast = [0.126, 0.113],
      keel = [-0.06, 0.151],
      neck = [reach, high],
      chin = [reach + 0.018, high + 0.065],
      beak = [reach + (kind === 0 ? 0.173 : 0.11), high + 0.06];
    function face(pts, l) {
      ctx.beginPath();
      for (let j = 0; j < pts.length; j++)
        ctx[j ? "lineTo" : "moveTo"](...pts[j]);
      ctx.closePath();
      const c = cl(l),
        base = green
          ? [Math.max(0, 94 * c - 74), 89 + c * 153, 61 + c * 108]
          : [127 + c * 128, 126 + c * 128, 121 + c * 130];
      const flat = green
        ? [0, 126 + 98 * c, 81 + 58 * c]
        : [207 + 48 * c, 207 + 48 * c, 201 + 51 * c];
      ctx.fillStyle = tone(base, flat, ink);
      ctx.fill();
      ctx.strokeStyle = green
        ? "rgba(0,55,39," + (0.34 + 0.52 * ink) + ")"
        : "rgba(46,43,38," + (0.17 + 0.53 * ink) + ")";
      ctx.lineWidth = Math.min(0.022, (0.39 + ink * 0.42) / size);
      ctx.stroke();
    }
    function panel(side) {
      const near = side === 1,
        A = wing + side * bank,
        B = A + flex;
      const elbow = [-0.075 + 0.082 * side, -len * 0.49 * Math.sin(A)],
        tip = [
          sweep + 0.085 * side - 0.074 * flex,
          elbow[1] - len * 0.51 * Math.sin(B),
        ];
      const rear = [elbow[0] - chord, elbow[1] + 0.062],
        front = [elbow[0] + 0.088, elbow[1] + 0.012],
        ridge = [
          mix(tip[0], front[0], 0.48) + rake * 0.35,
          mix(tip[1], front[1], 0.42),
        ];
      const light = (near ? 0.84 : 0.57) + 0.12 * Math.cos(A);
      face([a, rear, elbow], light - 0.23);
      face([a, elbow, b], light - 0.07);
      face([elbow, front, b], light - 0.32);
      face([rear, tip, elbow], light - 0.18);
      face([tip, ridge, elbow], light);
      face([ridge, front, elbow], light - 0.08);
    }
    panel(-1);
    const tip = [-tail, -0.05],
      low = [-tail + (kind === 0 ? 0.24 : 0.025), 0.12 + fork * 0.53],
      notch = [-tail + fork + 0.096, 0.052];
    face([a, tip, notch, keel], 0.86);
    face([notch, low, keel], 0.49);
    face([keel, breast, b, a], 0.31);
    face([a, b, neck, breast], 0.86);
    face([neck, chin, breast], 0.43);
    face([neck, beak, chin], 0.57);
    panel(1);
    ctx.restore();
  }
  let intro = 0,
    epoch = null;
  function guides(p, tx, ty) {
    const alpha = 1 - ease(0.235, 0.505, p);
    if (alpha === 0 || intro <= 0) return;
    pc.save();
    pc.translate(tx, ty);
    pc.scale(S, S);
    const u = 1 / S,
      gray = "#64675e",
      green = "#009c66";
    const between = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
    function stroke(points, c = gray, w = 0.72, d = [], progress = 1) {
      if (progress <= 0) return;
      pc.beginPath();
      pc.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) {
        const t = cl(progress * (points.length - 1) - (i - 1));
        if (t === 0) break;
        pc.lineTo(...between(points[i - 1], points[i], t));
      }
      pc.strokeStyle = c;
      pc.lineWidth = w * u;
      pc.setLineDash(d.map((v) => v * u));
      pc.stroke();
    }
    function plus(x, y, s = 0.011) {
      stroke(
        [
          [x - s, y],
          [x + s, y],
        ],
        "#343b34",
      );
      stroke(
        [
          [x, y - s],
          [x, y + s],
        ],
        "#343b34",
      );
    }
    pc.globalAlpha = alpha * 0.42;
    for (let j = 0; j < 4; j++) {
      const arc = ease(0.015 + j * 0.045, 0.49 + j * 0.055, intro);
      pc.beginPath();
      pc.ellipse(
        0.36,
        0.902,
        0.207 + 0.066 * j,
        0.037 + 0.016 * j,
        0,
        0,
        TAU * arc,
      );
      pc.lineWidth = 0.72 * u;
      pc.setLineDash(j % 2 ? [1.5 * u, 3 * u] : []);
      pc.strokeStyle = gray;
      pc.stroke();
    }
    for (let i = -10; i <= 10; i++)
      for (let j = -3; j <= 3; j++)
        if (Math.abs(i) + Math.abs(j) < 12) {
          const w =
            1.1 *
            u *
            ease(0.018 * Math.abs(i), 0.25 + 0.018 * Math.abs(i), intro);
          pc.fillStyle = gray;
          pc.fillRect(0.36 + i * 0.043, 0.902 + j * 0.032, w, w);
        }
    stroke(
      [
        [-0.09, 0.902],
        [0.852, 0.902],
      ],
      gray,
      0.72,
      [],
      ease(0, 0.39, intro),
    );
    stroke(
      [
        [0.36, 1.015],
        [0.36, 0.002],
      ],
      gray,
      0.7,
      [2, 4],
      ease(0.12, 0.63, intro),
    );
    stroke(
      [
        [0.02, 0.901],
        [0.02, 0.303],
        [0.42, 0.303],
      ],
      gray,
      0.72,
      [2, 4],
      ease(0.15, 0.69, intro),
    );
    stroke(
      [
        [0.725, 0.9],
        [0.725, 0.475],
        [1.035, 0.475],
      ],
      gray,
      0.72,
      [2, 4],
      ease(0.23, 0.73, intro),
    );
    pc.globalAlpha = alpha * 0.79;
    for (const [x, y] of [
      [0.02, 0.902],
      [0.36, 0.987],
      [0.725, 0.902],
      [0.02, 0.303],
      [0.725, 0.475],
      [0.36, 0.091],
    ])
      plus(
        x,
        y,
        0.011 * ease(0.16 + 0.41 * (1 - y), 0.28 + 0.41 * (1 - y), intro),
      );
    for (let i = 0; i < 81; i++) {
      let a = pi * (0.065 + i * 0.0107),
        r = 0.42,
        b = r + (i % 10 ? 0.009 : 0.024);
      stroke(
        [
          [0.36 + Math.cos(a) * r, 0.902 + 0.2 * r * Math.sin(a)],
          [0.36 + Math.cos(a) * b, 0.902 + (0.2 * r + b - r) * Math.sin(a)],
        ],
        gray,
        0.6,
        [],
        ease(0.16 + 0.005 * i, 0.23 + 0.005 * i, intro),
      );
    }
    pc.globalAlpha = alpha * 0.46;
    for (let j = 0; j < 2; j++) {
      const t = ease(0.24 + 0.06 * j, 0.89 + 0.09 * j, intro);
      const a = [0.18, 0.68 + j * 0.037],
        b = [0.399, 0.16 + j * 0.15],
        c = [0.81, 0.265 + j * 0.21],
        d = [1.118, -0.127 + j * 0.19];
      const ab = between(a, b, t),
        bc = between(b, c, t),
        cd = between(c, d, t),
        abc = between(ab, bc, t),
        bcd = between(bc, cd, t);
      pc.beginPath();
      pc.moveTo(...a);
      pc.bezierCurveTo(...ab, ...abc, ...between(abc, bcd, t));
      pc.setLineDash(j ? [2 * u, 4 * u] : []);
      pc.lineWidth = 0.72 * u;
      pc.strokeStyle = j ? gray : green;
      pc.stroke();
    }
    pc.globalAlpha = alpha;
    pc.fillStyle = green;
    for (const [x, y] of [
      [0.725, 0.475],
      [0.02, 0.902],
      [0.36, 0.091],
    ]) {
      let r = 0.005 * ease(0.18 + 0.43 * (1 - y), 0.36 + 0.43 * (1 - y), intro);
      pc.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    pc.restore();
  }
  const twigs = [
    [
      [423, 69, 33],
      [405, 82, 31],
      [370, 86, 43],
      [337, 103, 31],
      [315, 144, 69],
      [283, 117, 47],
      [255, 118, 38],
      [222, 132, 32],
      [204, 152, 46],
      [167, 149, 33],
      [142, 182, 60],
      [96, 207, 44],
      [105, 240, 63],
      [154, 240, 71],
      [219, 192, 76],
      [273, 228, 84],
      [215, 272, 53],
      [137, 268, 36],
      [189, 219, 35],
    ],
    [
      [480, 103, 30],
      [447, 126, 43],
      [415, 142, 36],
      [383, 127, 32],
      [362, 147, 35],
      [343, 200, 85],
      [400, 185, 47],
      [460, 174, 29],
      [497, 163, 30],
      [522, 152, 22],
      [417, 199, 26],
      [555, 176, 23],
      [519, 195, 27],
      [478, 221, 35],
      [435, 243, 55],
      [367, 256, 51],
      [333, 270, 40],
      [301, 261, 31],
    ],
    [
      [579, 243, 24],
      [536, 251, 37],
      [507, 258, 35],
      [475, 271, 32],
      [438, 280, 28],
      [388, 295, 62],
      [352, 309, 31],
      [320, 311, 29],
      [261, 321, 34],
      [297, 300, 26],
      [247, 281, 27],
      [177, 289, 32],
      [202, 311, 27],
      [156, 318, 32],
    ],
    [
      [540, 310, 30],
      [503, 304, 28],
      [477, 324, 34],
      [427, 345, 61],
      [455, 339, 33],
      [401, 329, 29],
      [371, 325, 24],
      [348, 341, 28],
      [313, 334, 32],
      [583, 328, 22],
      [551, 340, 33],
      [512, 344, 41],
      [478, 363, 38],
      [443, 366, 31],
      [398, 372, 25],
      [577, 377, 22],
      [529, 382, 28],
      [441, 409, 28],
      [408, 390, 24],
      [354, 397, 25],
      [291, 370, 39],
    ],
    [
      [49, 248, 27],
      [78, 274, 43],
      [47, 316, 30],
      [80, 305, 56],
      [130, 308, 62],
      [93, 339, 37],
      [50, 358, 29],
      [90, 375, 24],
      [141, 364, 32],
      [181, 356, 43],
      [213, 403, 40],
      [174, 397, 48],
      [205, 437, 56],
      [239, 465, 54],
      [252, 502, 52],
      [266, 537, 49],
      [316, 549, 43],
      [357, 553, 34],
      [203, 547, 55],
      [146, 555, 41],
      [97, 560, 30],
    ],
  ];
  const canopy = twigs.flat().map(([x, y, s], i) => {
    const r = rand(),
      t = rand(),
      phase = rand() * TAU;
    let birth =
      0.028 + 0.304 * (1 - x / 620) + (0.206 * y) / 620 + 0.042 * (t - 0.5);
    if (y >= 390 && x < 360)
      birth = 0.398 + (0.106 * (y - 390)) / 180 + (0.5 - r) * 0.014;
    else birth = Math.min(0.394, birth);
    return {
      x: x / 620,
      y: y / 620,
      s: s / 620,
      birth,
      r,
      t,
      phase,
      accent: [4, 14, 24, 33, 42, 54, 64, 80, 87, 92].includes(i),
    };
  });
  const layer = document.createElement("canvas"),
    N = 960,
    pc = paper.getContext("2d");
  layer.width = layer.height = N;
  const lc = layer.getContext("2d"),
    field = new Float32Array(N * N),
    owner = new Float32Array(N * N);
  let pixels,
    prior = -1;
  function cutPaper() {
    lc.drawImage(tree, 0, 0, N, N);
    pixels = lc.getImageData(0, 0, N, N);
    owner.fill(1e5);
    // Blend the local departure clocks over overlapping patches of paper.
    const sum = new Float32Array(N * N);
    const trunk = new Float32Array(N * N);
    owner.fill(0);
    const sin = Math.sin,
      cos = Math.cos;
    for (const { x, y, s, birth } of canopy) {
      const u = x * N,
        v = y * N,
        r = s * N * 0.41 + 18;
      for (
        let j = Math.max(0, Math.floor(v - 4 * r));
        j < Math.min(N, v + 4 * r);
        j++
      )
        for (
          let i = Math.max(0, Math.floor(u - 4 * r));
          i < Math.min(N, u + 4 * r);
          i++
        ) {
          const dx = i - u,
            dy = j - v,
            k = j * N + i,
            d = (dx * dx + 1.42 * dy * dy + 0.42 * dx * dy) / (r * r);
          const wt = 1 / (0.26 + d) ** 2;
          sum[k] += wt;
          field[k] += wt * birth;
        }
    }
    // Preserve long fibers along the trunk and its forks as the surrounding paper opens.
    function fiber(points) {
      for (let j = 1; j < points.length; j++) {
        const [x, y, r, v] = points[j - 1],
          [a, b, s, w] = points[j],
          dx = a - x,
          dy = b - y,
          L = dx * dx + dy * dy;
        const pad = Math.max(r, s) * 1.7,
          m = N / 620;
        for (
          let J = Math.max(0, Math.floor((Math.min(y, b) - pad) * m));
          J < Math.min(N, (Math.max(y, b) + pad) * m);
          J++
        )
          for (
            let I = Math.max(0, Math.floor((Math.min(x, a) - pad) * m));
            I < Math.min(N, (Math.max(x, a) + pad) * m);
            I++
          ) {
            const i = I / m - x,
              h = J / m - y,
              t = cl((i * dx + h * dy) / L),
              dist = Math.hypot(i - t * dx, h - t * dy) / mix(r, s, t);
            const k = J * N + I;
            trunk[k] = Math.max(
              trunk[k],
              mix(v, w, t) * (1 - ease(0.25, 1.65, dist)),
            );
          }
      }
    }
    fiber([
      [250, 542, 68, 1],
      [234, 480, 42, 1],
      [205, 437, 36, 1],
      [177, 398, 31, 1],
      [166, 355, 22, 0.96],
      [212, 308, 18, 0.9],
      [221, 246, 14, 0.68],
      [267, 188, 12, 0.34],
      [359, 107, 11, 0],
    ]);
    fiber([
      [174, 361, 21, 0.92],
      [234, 328, 18, 0.91],
      [285, 279, 13, 0.81],
      [379, 244, 14, 0.47],
      [471, 199, 9, 0],
    ]);
    fiber([
      [215, 423, 27, 1],
      [264, 381, 17, 0.9],
      [319, 368, 12, 0.72],
      [383, 393, 11, 0.41],
      [453, 377, 8, 0],
    ]);
    fiber([
      [241, 400, 14, 0.9],
      [288, 338, 12, 0.75],
      [380, 293, 10, 0.46],
      [505, 266, 10, 0],
    ]);
    fiber([
      [166, 385, 18, 0.92],
      [121, 356, 11, 0.7],
      [74, 306, 9, 0],
    ]);
    fiber([
      [167, 365, 16, 0.9],
      [128, 303, 14, 0.66],
      [118, 245, 10, 0],
    ]);
    for (let k = 0; k < field.length; k++) {
      const x = ((k % N) * 620) / N,
        y = (Math.floor(k / N) * 620) / N;
      const value = Math.min(255, Math.round(pixels.data[4 * k + 1] * 1.04));
      pixels.data[4 * k] =
        pixels.data[4 * k + 1] =
        pixels.data[4 * k + 2] =
          value;
      const body = ease(342, 446, y) * (1 - ease(300, 400, x)),
        base = ease(496, 565, y);
      const grain =
        sin(x * 0.092 + y * 0.135 + sin(y * 0.051) * 2.3) *
          cos(y * 0.044 - x * 0.076) +
        0.45 * sin(x * 0.25 + y * 0.28);
      const strand =
        sin(0.157 * (x - 0.61 * y) + 2 * sin(y * 0.037)) +
        0.5 * cos((x - 0.81 * y) * 0.38);
      const clock = sum[k] ? field[k] / sum[k] : 0.34;
      const fiberClock = 0.341 + 0.119 * trunk[k] + 0.025 * base;
      const local = clock + 0.018 + 0.014 * grain;
      const canopyTime = local + Math.max(0, fiberClock - local) * trunk[k];
      const finalTime = mix(
        canopyTime,
        0.454 + 0.023 * base + 0.012 * strand + 0.014 * trunk[k],
        body,
      );
      const width = mix(0.067 + 0.054 * trunk[k], 0.141, body);
      field[k] = Math.min(0.554 - width * 0.5, finalTime);
      owner[k] = 1 / width;
    }
    lc.putImageData(pixels, 0, 0);
  }
  function sculpture(p, tx, ty) {
    pc.clearRect(0, 0, W, H);
    if (p > 0.58) return;
    guides(p, tx, ty);
    if (prior !== p) {
      for (let k = 0; k < field.length; k++) {
        const a = 0.5 + (field[k] - p) * owner[k];
        pixels.data[4 * k + 3] =
          a >= 1 ? 255 : a <= 0 ? 0 : 255 * a * a * (3 - 2 * a);
      }
      lc.putImageData(pixels, 0, 0);
      prior = p;
    }
    pc.save();
    pc.globalCompositeOperation = "multiply";
    pc.drawImage(layer, tx, ty, S, S);
    pc.restore();
  }
  const all = [...birds, ...canopy],
    steps = 360;
  for (let [i, o] of all.entries()) {
    o.kind = i === 0 ? 0 : Math.floor(rand() * 7);
    o.birth ??= 0;
    o.path = new Float32Array(4 * (steps + 1));
    o.speed = 0.83 + rand() * 0.36;
    o.depth = rand();
    o.band = rand() > 0.54 ? 1 : -1;
  }
  // Fixed envelopes keep the flock reversible. Each bout of active flight has
  // a short attack and a longer recovery, with independent gaps between bouts.
  for (const o of all) {
    o.power = new Float32Array(steps + 1);
    o.response = 15 + rand() * 8;
    o.cruise = 0.82 + 0.36 * rand();
    o.inertia = 0.78 + 0.42 * rand();
    o.bouts = [];
    for (let start = o.birth - (o.birth ? 0 : rand() * 0.2); start < 1;) {
      const span = 0.1 + rand() * 0.13;
      o.bouts.push([start, span, 0.72 + 0.42 * rand()]);
      start += span * (0.79 + rand() * 0.56);
    }
  }
  function effort(o, p, x, y, age, free) {
    let thrust = 0;
    for (const [start, span, strength] of o.bouts) {
      const u = (p - start) / span;
      if (u > 0 && u < 1)
        thrust += strength * ease(0, 0.25, u) * (1 - ease(0.27, 1, u));
    }
    const launch = free ? 0 : 1 - ease(0.008, 0.068 * o.inertia, age);
    const power = mix(thrust, 1, launch);
    // Nearby birds encounter the same pockets of rising air at different times.
    const gust =
      Math.sin(19 * p - 6.6 * x + 3.1 * y + 0.8 * o.band) * 0.18 +
      Math.sin(31 * p + 3 * x - 8 * y) * 0.093;
    const finish = ease(0.72, 0.94, p);
    const pulse = (power - 0.435) * o.inertia;
    const gate = free ? ease(0.006, 0.145, p) : ease(0, 0.032, age);
    const pace = clamp(
      mix(o.speed, o.cruise + 1.26 * pulse + gust, gate * (1 - 0.48 * finish)),
      0.28,
      2.04,
    );
    const lift =
      gate *
      (1 - finish) *
      (-0.48 * pulse - 0.43 * gust + 0.105 * Math.sin(21 * p + o.phase));
    return { pace, lift, power, response: o.response };
  }

  function camera(p) {
    const pan = ease(0.145, 0.56, p);
    return [
      mix(X, W * 0.015 - S * 0.045, pan),
      mix(Y, H * (M ? 0.265 : 0.172), pan),
    ];
  }
  // Integrate in the moving camera's world space, then sample the same tracks in either direction.
  function simulate() {
    const D = Math.min(W, H),
      w = W / D,
      h = H / D,
      dt = 1 / steps;
    for (let o of all) {
      o.u = (X + o.x * S) / D;
      o.v = (Y + o.y * S) / D;
      o.dx = w * (o.birth === 0 ? 0.2 : 0.72) * o.speed;
      o.dy = h * (o.birth === 0 ? -0.1 : -0.65 - 0.36 * o.r);
      o.span = (0.013 + 0.385 * o.s + 0.011 * o.depth) * (M ? 1.24 : 1);
    }
    for (let n = 0; n <= steps; n++) {
      const p = n * dt,
        [tx, ty] = camera(p),
        live = all.filter((o) => o.birth <= p);
      for (let o of all) {
        const k = n * 4;
        o.path[k] = o.u * D + tx - X;
        o.path[k + 1] = o.v * D + ty - Y;
        o.path[k + 2] = o.dx;
        o.path[k + 3] = o.dy;
      }
      for (let o of live) {
        const age = p - o.birth,
          free = o.birth === 0;
        let ax = 0,
          ay = 0,
          cx = 0,
          cy = 0,
          rx = 0,
          ry = 0,
          total = 0;
        const radius = 0.125 + 0.035 * o.depth;
        for (let b of live) {
          if (o === b) continue;
          const x = b.u - o.u,
            y = b.v - o.v,
            dd = x * x + y * y;
          if (dd > radius * radius) continue;
          const d = Math.sqrt(dd) + 0.00001,
            f = (1 - d / radius) * (x < -0.03 ? 0.5 : 1);
          ax += (b.dx - o.dx) * f;
          ay += (b.dy - o.dy) * f;
          cx += x * f;
          cy += y * f;
          total += f;
          const buffer = (o.span + b.span) * 0.59 + 0.012;
          if (d < buffer) {
            let push = (1 - d / buffer) ** 1.35 / d;
            rx -= x * push;
            ry -= y * push;
          }
        }
        const weight = 1 / Math.max(0.5, total),
          x = o.path[4 * n] / W,
          y = o.path[4 * n + 1] / H;
        const drift =
          (free
            ? 0.12 + 0.49 * ease(0.03, 0.34, p)
            : 0.98 + 0.32 * ease(0.25, 0.62, p)) +
          0.4 * ease(0.57, 0.79, p);
        const turn = p * 8.7 + x * 4.65 + o.band * 0.48;
        const altitude =
          0.36 +
          0.137 * Math.sin(turn) +
          0.077 * o.band +
          0.062 * (o.depth - 0.5) -
          0.72 * ease(0.52, 0.963, p);
        const drive = effort(o, p, x, y, age, free);
        const speed = drift * w * drive.pace;
        o.power[n] = drive.power;
        const goalX = speed + w * 0.19 * Math.sin(turn + o.phase * 0.15);
        const glide = free ? ease(0, 0.28, p) : ease(0.021, 0.15, age);
        const goalY =
          h * drive.lift +
          h *
            mix(
              free ? -0.1 : -0.83,
              clamp((altitude - y) * 5.6, -1.6, 1.15) +
                0.32 * Math.cos(turn) -
                1.38 * ease(0.56, 0.83, p),
              glide,
            );
        const damping = free ? ease(0, 0.17, p) : ease(0, 0.035, age);
        // Share heading more strongly than speed. A bird in open air can surge ahead.
        const along =
          (ax * o.dx + ay * o.dy) / Math.max(0.008, o.dx * o.dx + o.dy * o.dy);
        const lag = clamp(cx * weight * 5, -0.16, 0.24);
        o.fx =
          drive.response * (goalX + w * lag - o.dx) +
          damping *
            (weight * ((ax - 0.81 * along * o.dx) * 6 + cx * 49) + rx * 39);
        o.fy =
          12 * (goalY - o.dy) +
          damping *
            (weight * ((ay - 0.81 * along * o.dy) * 7 + cy * 49) + ry * 39);
      }
      for (let o of live) {
        o.dx = clamp(o.dx + dt * o.fx, 0.06 * w, 2.6 * w);
        o.dy = clamp(o.dy + dt * o.fy, -2.65 * h, 1.15 * h);
        o.u += dt * o.dx;
        o.v += dt * o.dy;
      }
    }
  }
  function clamp(x, a, b) {
    return Math.max(a, Math.min(x, b));
  }
  function frame(p, time) {
    const q = reduce.matches ? 0 : 0.78 + time * ease(0, 0.055, p),
      lift = ease(0.008, 0.265, p);
    ctx.clearRect(0, 0, W, H);
    copy.style.transform = "translateY(" + -H * 0.53 * lift + "px)";
    copy.style.opacity = 1 - ease(0.02, 0.2, p);
    copy.inert = p > 0.2;
    const [tx, ty] = camera(p);
    sculpture(p, tx, ty);
    const rendered = [];
    const f = p * steps,
      n = Math.min(steps - 1, Math.floor(f)),
      k = n * 4;
    for (const o of all) {
      const age = p - o.birth;
      if (age < 0) continue;
      const free = o.birth === 0,
        stage = ease(0, free ? 0.49 : 0.2, age),
        path = o.path;
      const get = (j) => mix(path[k + j], path[k + j + 4], f - n);
      let x = get(0),
        y = get(1);
      const size = mix(S * o.s, Math.min(W, H) * o.span, stage);
      const phase = o.phase + q * (5.1 + o.r * 3.35) + age * (9 + 6 * o.speed);
      const sway = (free ? 1 : ease(0.0, 0.11, age)) * (1 - ease(0.6, 0.91, p));
      x += size * sway * 0.075 * Math.sin(q * 1.22 + o.phase);
      y += size * sway * 0.109 * Math.sin(q * 1.43 + o.phase + age * 4);
      const rise = free ? 1 : ease(0, 0.064, age);
      const drive = mix(o.power[n], o.power[n + 1], f - n);
      const glide =
        mix(
          ease(0.28, 0.9, Math.sin(o.phase + q * 0.97 + age * 12)),
          cl(0.96 - drive * 1.13),
          ease(0, 0.066, age) * 0.84,
        ) * rise;
      const wing = mix(
        0.94,
        0.43 + (0.9 - 0.78 * glide) * Math.sin(phase + 0.16 * Math.sin(phase)),
        rise,
      );
      const near = Math.max(0, k - 32),
        far = Math.min(steps * 4, k + 32);
      const heading = (j) => Math.atan2(path[j + 3], path[j + 2]);
      const turn = clamp((heading(far) - heading(near)) * 0.66, -0.73, 0.73);
      const bank =
        0.29 + 0.38 * o.depth + turn * 0.6 + 0.23 * Math.sin(phase * 0.25);
      const flex =
        0.29 * Math.cos(phase + 0.4) * (1 - glide) + 0.12 * (o.depth - 0.5);
      const rot = mix(
        -0.165,
        clamp(Math.atan2(get(3), get(2)) * 0.63, -0.96, 0.52),
        ease(0, free ? 0.265 : 0.073, age),
      );
      y += rise * size * 0.048 * Math.sin(phase - 0.95);
      if (x > W + size || y < -size || x < -size) continue;
      const delay =
        0.09 + 0.5 * cl((o.x - 0.48) * 0.9 + (0.28 - o.y) * 0.8) + 0.065 * o.r;
      const entrance = free ? ease(delay, delay + 0.34, intro) : 1;
      rendered.push([
        x,
        y - (1 - entrance) * size * 0.125,
        size,
        rot,
        wing,
        bank,
        o.accent,
        ease(0.22, 0.62, p) * ease(0, 0.12, age),
        o.kind,
        flex,
        free ? entrance : ease(0, 0.029, age),
      ]);
    }
    rendered
      .sort((a, b) => a[2] - b[2])
      .forEach((v) => {
        ctx.globalAlpha = v.pop();
        crane(...v);
      });
    ctx.globalAlpha = 1;
  }
  let active = false,
    zero = null,
    raf = 0;
  function update(t) {
    raf = 0;
    const p = reduce.matches
      ? 0
      : cl(-track.getBoundingClientRect().top / Math.max(1, dist));
    if (p === 0) {
      zero = null;
      active = false;
    } else if (zero === null) {
      zero = t;
      active = true;
    }
    const previous = intro;
    if (epoch === null) epoch = t;
    intro = Math.max(
      intro,
      reduce.matches ? 1 : cl((t - epoch) / 2050),
      ease(0, 0.098, p),
    );
    if (last !== p || previous !== intro || (active && p < 0.98)) {
      frame(p, zero === null ? 0 : (t - zero) / 1000);
      last = p;
      track.setAttribute("data-ready", "");
    }
    if ((intro < 1 || (p > 0 && p < 0.98)) && !document.hidden) request();
  }
  function request() {
    if (!disposed && !raf) raf = requestAnimationFrame(update);
  }

  // Site change (Dec 15, 2026, performance): resize() reruns the flock's simulation (~80 ms), and the ResizeObserver's first call repeated the
  // layout() the start had just done with nothing changed; a layout with the same measures now does nothing.
  let measured = "";
  function layout() {
    if (disposed || !stage.clientWidth || !stage.clientHeight) return;
    const key = [stage.clientWidth, stage.clientHeight, copy.offsetTop, copy.offsetHeight, track.offsetHeight,
      matchMedia("(max-width:920px) and (orientation:portrait)").matches].join();
    if (key === measured) return;
    measured = key;
    resize();
    request();
  }
  const abort = new AbortController(),
    options = { passive: true, signal: abort.signal };
  const observer = new ResizeObserver(layout);
  track.setAttribute("data-mounted", "");
  Promise.all([document.fonts.ready, tree.decode()])
    .then(() => {
      if (disposed) return;
      cutPaper();
      // Site change (Dec 15, 2026, performance): the paper cut (~180 ms) and the first layout's simulation (~80 ms) ran as one block on the main
      // thread as the page arrived; a macrotask between them lets the browser paint and answer input in between. Same results, same order.
      return new Promise((r) => setTimeout(r, 0));
    })
    .then(() => {
      if (disposed) return;
      addEventListener("scroll", request, options);
      addEventListener("resize", layout, options);
      reduce.addEventListener("change", layout, options);
      document.addEventListener("visibilitychange", request, options);
      observer.observe(stage);
      observer.observe(copy);
      layout();
    })
    .catch((error) => {
      if (!disposed)
        console.warn("NEAR community hero using still artwork", error);
    });
  return function dispose() {
    disposed = true;
    cancelAnimationFrame(raf);
    observer.disconnect();
    abort.abort();
    track.removeAttribute("data-ready");
    track.removeAttribute("data-mounted");
    copy.style.opacity = saved.opacity;
    copy.style.transform = saved.transform;
    copy.inert = saved.inert;
    ctx.clearRect(0, 0, W, H);
    pc.clearRect(0, 0, W, H);
  };
}
