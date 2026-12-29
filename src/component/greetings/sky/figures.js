import { clamp, isInside, lerp } from "./helpers";

// stars [x, y, magnitude], lines between them, and the engraving behind
export const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const spline = (pts, closed = false, n = 10) => {
  const out = [],
    L = pts.length,
    at = (i) =>
      closed ? pts[(i + L) % L] : pts[Math.max(0, Math.min(L - 1, i))];
  for (let i = 0; i < (closed ? L : L - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n,
        t2 = t * t,
        t3 = t2 * t;
      out.push(
        [0, 1].map(
          (j) =>
            0.5 *
            (2 * b[j] +
              (c[j] - a[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 +
              (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3),
        ),
      );
    }
  }
  out.push(closed ? out[0] : pts[L - 1]);
  return out;
};
const join = (...parts) => parts.flat();
const inPoly = (poly) => {
  const xs = poly.map(([x]) => x);
  const ys = poly.map(([, y]) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  return (x, y) =>
    x >= left && x <= right && y >= top && y <= bottom && isInside(poly, x, y);
};
const circle = (cx, cy, r, a0 = 0, a1 = Math.PI * 2, n = 48) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
const LEVEL = [0.12, 0.62, 0.36, 0.84];
// tonal hatching: darker areas let more lines through
const hatch = (
  inside,
  tone,
  { angle = -45, gap = 3.2, size = 220, bow = 0 } = {},
) => {
  const a = (angle * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    out = [];
  let k = 0;
  for (let v = -size; v <= size; v += gap, k++) {
    let run = null;
    for (let u = -size; u <= size; u += 1.5) {
      const w = v + bow * u * u,
        x = u * c - w * s,
        y = u * s + w * c;
      if (inside(x, y) && tone(x, y) > LEVEL[k % 4]) (run ??= []).push([x, y]);
      else if (run) {
        if (run.length > 3) out.push(bow ? run : [run[0], run[run.length - 1]]);
        run = null;
      }
    }
    if (run?.length > 3) out.push([run[0], run[run.length - 1]]);
  }
  return out;
};
const between = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

function envelope() {
  const TL = [-104, -62],
    TR = [102, -66],
    BR = [106, 64],
    BL = [-100, 68],
    T = [3, 18];
  const L = [-22, 4],
    R = [27, 1];
  const flap = [TL, TR, T],
    left = [TL, L, BL],
    right = [TR, R, BR],
    bottom = [BL, L, T, R, BR];
  const strokes = [
    [TL, TR, BR, BL, TL],
    [TL, ...spline([[-9, 10], T, [14, 9]]), TR],
    [BL, L],
    [BR, R],
    ...hatch(
      (x, y) => inPoly(left)(x, y) && !inPoly(flap)(x, y),
      (x) => clamp(0.15 + (x + 104) / 110),
      { angle: 38, gap: 3 },
    ),
    ...hatch(
      (x, y) => inPoly(right)(x, y) && !inPoly(flap)(x, y),
      (x) => clamp(0.75 - (x - 27) / 130),
      { angle: -38, gap: 3 },
    ),
    // shadow the flap throws on the body
    ...hatch(
      (x, y) => inPoly(bottom)(x, y) && Math.hypot(x - 3, y - 18) > 17,
      (x, y) => clamp(1 - (y - 14 - Math.abs(x - 3) * -0.55) / 34),
      { angle: 0, gap: 2.6 },
    ),
    ...hatch(inPoly(flap), (x, y) => clamp(0.5 - (y + 66) / 46), {
      angle: -2,
      gap: 3.4,
    }),
  ];
  // wax seal
  const wob = (r, k) =>
    Array.from({ length: 61 }, (_, i) => {
      const a = (i / 60) * Math.PI * 2,
        q = r + Math.sin(a * 5 + k) * 0.9 + Math.sin(a * 3) * 0.7;
      return [3 + q * Math.cos(a), 18 + q * Math.sin(a)];
    });
  strokes.push(wob(16, 0), wob(11.5, 1));
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283;
    if (Math.sin(a - 0.6) > -0.2)
      strokes.push([
        [3 + 12 * Math.cos(a), 18 + 12 * Math.sin(a)],
        [3 + 15.4 * Math.cos(a), 18 + 15.4 * Math.sin(a)],
      ]);
  }
  return {
    stars: [
      [...TL, 2.1],
      [...TR, 2.7],
      [...BR, 2.9],
      [...BL, 2.3],
      [...T, 1.2],
      [-47, -20, 4.3],
      [58, -29, 4.6],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 5],
      [5, 4],
      [4, 6],
      [6, 1],
    ],
    strokes,
    box: [-120, -84, 122, 86],
  };
}

function cat() {
  const earL = [-37, -132],
    earR = [45, -132];
  const headTop = spline([
    [-12, -114],
    [4, -118],
    [20, -114],
  ]);
  const right = spline([
    [46, -101],
    [55, -83],
    [52, -65],
    [40, -50],
    [37, -38],
    [45, -12],
    [58, 26],
    [74, 66],
    [79, 97],
    [67, 119],
    [44, 125],
  ]);
  const base = spline([
    [44, 125],
    [4, 127],
    [-40, 125],
  ]);
  const left = spline([
    [-40, 125],
    [-64, 119],
    [-77, 97],
    [-69, 64],
    [-52, 26],
    [-38, -12],
    [-29, -38],
    [-32, -50],
    [-44, -65],
    [-47, -83],
    [-38, -101],
  ]);
  const body = join(
    left,
    spline([[-38, -101], [-41, -116], earL]),
    spline([earL, [-24, -124], [-12, -114]]),
    headTop,
    spline([[20, -114], [32, -124], earR]),
    spline([earR, [49, -116], [46, -101]]),
    right,
    base,
  );
  const tOut = spline([
    [52, 124],
    [86, 130],
    [122, 122],
    [144, 98],
    [148, 68],
    [134, 46],
    [114, 44],
    [106, 58],
  ]);
  const tIn = spline([
    [106, 58],
    [118, 57],
    [128, 68],
    [126, 88],
    [110, 104],
    [84, 110],
    [70, 111],
  ]);
  const tail = join(tOut, tIn);
  const r = random(11),
    B = inPoly(body),
    T = inPoly(tail);
  const strokes = [
    join(left, spline([[-38, -101], [-41, -116], earL])),
    spline([earL, [-24, -124], [-12, -114]]),
    headTop,
    spline([[20, -114], [32, -124], earR]),
    join(spline([earR, [49, -116], [46, -101]]), right),
    base,
    tOut,
    tIn,
    spline([
      [-29, -102],
      [-33, -113],
      [-34, -124],
    ]),
    spline([
      [37, -102],
      [41, -113],
      [42, -124],
    ]),
    // haunches and spine
    spline([
      [-46, 122],
      [-33, 110],
      [-28, 88],
      [-34, 64],
      [-47, 46],
    ]),
    spline([
      [50, 121],
      [38, 110],
      [33, 88],
      [39, 64],
      [52, 46],
    ]),
    spline([
      [6, -50],
      [4, -10],
      [2, 40],
      [2, 84],
    ]),
  ];
  // fur: short strokes that follow the form
  const tone = (x, y) => {
    const head = y < -44,
      w = head ? 47 : 36 + (y + 48) * 0.24,
      u = (x - 5) / w;
    let t =
      0.26 + 0.55 * clamp(-u * 0.9 + 0.12) + 0.5 * clamp(Math.abs(u) - 0.5);
    if (y > -60 && y < -24) t += 0.42 * (1 - Math.abs(y + 40) / 16);
    if (y > 96) t += 0.25;
    t += 0.3 * Math.exp(-((x - 4) ** 2) / 40) * (y > -40 ? 1 : 0);
    return clamp(t);
  };
  for (let y = -130; y < 124; y += 5.2)
    for (let x = -80; x < 80; x += 4.1) {
      const px = x + (r() - 0.5) * 3.6,
        py = y + (r() - 0.5) * 4.6;
      if (r() > tone(px, py) * 1.15) continue;
      const w = py < -48 ? 0.012 : 0.0062,
        a =
          Math.PI / 2 -
          (px - 5) * w * (py < -48 ? -0.9 : 1) +
          (r() - 0.5) * 0.2,
        l = 5 + r() * 6;
      const q = [px + Math.cos(a) * l, py + Math.sin(a) * l],
        m = [px + Math.cos(a) * l * 0.5 + 0.6, py + Math.sin(a) * l * 0.5];
      if (B(px, py) && B(...q)) strokes.push([[px, py], m, q]);
    }
  const mid = spline(
    [
      [58, 118],
      [88, 120],
      [118, 112],
      [136, 92],
      [138, 68],
      [126, 52],
      [112, 51],
    ],
    false,
    9,
  );
  for (let i = 1; i < mid.length - 1; i++) {
    const [a, b] = [mid[i - 1], mid[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    const k = 0.25 + 0.2 * r();
    const s = [mid[i][0] + n[0] * 9, mid[i][1] + n[1] * 9],
      e = [mid[i][0] + n[0] * 9 * k, mid[i][1] + n[1] * 9 * k];
    for (const [p, q] of [[s, e]]) {
      const pts = [0, 0.25, 0.5, 0.75, 1]
        .map((t) => between(p, q, t))
        .filter((z) => T(...z));
      if (pts.length > 1) strokes.push([pts[0], pts[pts.length - 1]]);
    }
  }
  // head tipped back towards the pole
  const tilt = ([x, y, ...m]) => {
    const k = clamp((-34 - y) / 22) * 0.17,
      dx = x - 4,
      dy = y + 40;
    return [
      4 + dx * Math.cos(k) - dy * Math.sin(k),
      -40 + dx * Math.sin(k) + dy * Math.cos(k),
      ...m,
    ];
  };
  const out = {
    stars: [
      [...earL, 2.0],
      [-12, -114, 3.8],
      [20, -114, 3.9],
      [...earR, 1.7],
      [55, -80, 3.3],
      [38, -44, 2.9],
      [58, 26, 3.5],
      [77, 88, 2.4],
      [44, 125, 3.1],
      [-40, 125, 2.8],
      [-75, 90, 2.2],
      [-52, 24, 3.6],
      [-30, -44, 2.8],
      [-47, -80, 3.4],
      [122, 122, 3.0],
      [148, 68, 2.6],
      [107, 52, 1.4],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [8, 9],
      [9, 10],
      [10, 11],
      [11, 12],
      [12, 13],
      [13, 0],
      [8, 14],
      [14, 15],
      [15, 16],
    ],
    strokes,
    box: [-94, -146, 164, 142],
  };
  out.stars = out.stars.map(tilt);
  out.strokes = strokes.map((s) => s.map(tilt));
  return out;
}

function bridge() {
  const deck = (x) => 46 - 9 * (1 - (x / 190) ** 2),
    TX = 92,
    TY = -84;
  const main = (x) => TY + (deck(0) - 9 - TY) * (1 - (x / TX) ** 2),
    side = (x) => {
      const t = (Math.abs(x) - TX) / (190 - TX);
      return TY + (deck(190) - TY) * (t * 0.72 + 0.28 * (1 - (1 - t) ** 2));
    };
  const cable = (x) => (Math.abs(x) <= TX ? main(x) : side(x));
  const line = (f, a, b, n = 40) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const x = a + ((b - a) * i) / n;
      return [x, f(x)];
    });
  const strokes = [
    line(cable, -190, -TX),
    line(cable, -TX, TX, 60),
    line(cable, TX, 190),
    line((x) => cable(x) - 2.2, -TX, TX, 60),
    line(deck, -190, 190),
    line((x) => deck(x) + 4, -190, 190),
    line((x) => deck(x) + 9, -190, 190),
  ];
  for (let x = -182; x <= 182; x += 7)
    if (Math.abs(Math.abs(x) - TX) > 5) {
      if (deck(x) - cable(x) > 4)
        strokes.push([
          [x, cable(x)],
          [x, deck(x)],
        ]);
    }
  for (let x = -190; x < 186; x += 8)
    strokes.push([
      [x, deck(x) + 4],
      [x + 4, deck(x + 4) + 9],
      [x + 8, deck(x + 8) + 4],
    ]);
  for (const s of [-1, 1]) {
    const c = s * TX,
      leg = (o) => [
        [c + o * 0.8, TY - 4],
        [c + o, 92],
      ];
    strokes.push(
      leg(-9),
      leg(-5),
      leg(5),
      leg(9),
      [
        [c - 9, TY - 4],
        [c + 9, TY - 4],
      ],
      [
        [c - 6, TY - 9],
        [c + 6, TY - 9],
        [c + 8, TY - 4],
      ],
      [
        [c - 6, TY - 9],
        [c - 8, TY - 4],
      ],
    );
    for (const y of [-58, -30, -4])
      strokes.push(
        [
          [c - 5, y],
          [c + 5, y],
        ],
        [
          [c - 5, y + 4],
          [c + 5, y + 4],
        ],
        [
          [c - 5, y + 4],
          [c + 5, y + 24],
        ],
        [
          [c + 5, y + 4],
          [c - 5, y + 24],
        ],
      );
    for (let y = TY; y < 92; y += 2.6)
      strokes.push([
        [c + 5, y],
        [c + 8.8, y],
      ]);
    strokes.push([
      [c - 16, 92],
      [c + 16, 92],
      [c + 18, 101],
      [c - 18, 101],
      [c - 16, 92],
    ]);
    for (let y = 94; y < 101; y += 2.2)
      strokes.push([
        [c, y],
        [c + 17, y],
      ]);
  }
  const r = random(5);
  for (let y = 105, k = 0; y < 128; y += 4.4, k++)
    for (let x = -186 + r() * 20 + k * 7; x < 176 - k * 7;) {
      const l = 14 + r() * 40 * (1 - k * 0.12);
      strokes.push(
        line(
          (q) => y + Math.sin(q * 0.16 + k * 2) * 0.9,
          x,
          Math.min(x + l, 186 - k * 7),
          10,
        ),
      );
      x += l + 5 + r() * 26;
    }
  return {
    stars: [
      [-190, deck(190), 2.6],
      [-TX, TY - 4, 1.5],
      [-46, main(46), 3.8],
      [0, main(0), 2.9],
      [46, main(46), 3.9],
      [TX, TY - 4, 1.9],
      [190, deck(190), 2.4],
      [-TX, deck(TX), 3.3],
      [TX, deck(TX), 3.2],
      [-TX, 96, 2.8],
      [TX, 96, 2.5],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [0, 7],
      [7, 8],
      [8, 6],
      [1, 7],
      [7, 9],
      [5, 8],
      [8, 10],
    ],
    strokes,
    box: [-206, -108, 206, 134],
  };
}

function camera() {
  const cx = 6,
    cy = 14;
  const body = join(
    spline([
      [-104, -34],
      [-101, -43],
      [-92, -46],
    ]),
    [[-40, -47]],
    [
      [-29, -72],
      [38, -73],
      [50, -47],
    ],
    spline([
      [96, -46],
      [105, -43],
      [108, -34],
    ]),
    spline([
      [109, 60],
      [106, 69],
      [97, 72],
    ]),
    spline([
      [-93, 73],
      [-102, 70],
      [-105, 61],
    ]),
  );
  body.push(body[0]);
  const B = inPoly(body),
    out = (x, y) => Math.hypot(x - cx, y - cy);
  const strokes = [
    body,
    [
      [-104, -26],
      [-46 + 8, -26],
    ],
    [
      [52, -26],
      [108, -26],
    ],
    [
      [-105, 54],
      [-33, 54],
    ],
    [
      [44, 54],
      [109, 54],
    ],
    circle(cx, cy, 51),
    circle(cx, cy, 46),
    circle(cx, cy, 34),
    circle(cx, cy, 31),
    circle(cx, cy, 13),
    [
      [-22, -66],
      [30, -67],
      [35, -52],
      [-28, -51],
      [-22, -66],
    ],
    ...[
      [-84, -58, 18],
      [68, -56, 24],
    ].flatMap(([x, y, w]) => [
      [
        [x, -46],
        [x, y],
        [x + w, y],
        [x + w, -46],
      ],
      ...Array.from({ length: Math.floor(w / 2.6) }, (_, i) => [
        [x + 2 + i * 2.6, y + 1.5],
        [x + 2 + i * 2.6, -48],
      ]),
    ]),
    ...hatch(
      (x, y) => y > -26 && y < 54 && B(x, y) && out(x, y) > 53,
      (x, y) =>
        clamp(
          0.92 -
            Math.abs(x - 96) / 260 -
            (x > 60 ? 0.1 : 0) +
            (out(x, y) < 68 && x > cx ? 0.35 : 0),
        ),
      { angle: 45, gap: 3 },
    ),
    ...hatch(
      (x, y) => x > -21 && x < 32 && y > -65 && y < -53,
      () => 0.7,
      { angle: 60, gap: 2.4 },
    ),
  ];
  // knurled ring, aperture blades, glass
  for (let i = 0; i < 84; i++) {
    const a = (i / 84) * 6.2832,
      d = Math.cos(a - 0.7);
    if (d > -0.55 || i % 2)
      strokes.push([
        [cx + 46.8 * Math.cos(a), cy + 46.8 * Math.sin(a)],
        [cx + 50.4 * Math.cos(a), cy + 50.4 * Math.sin(a)],
      ]);
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.2832 + 0.2,
      b = a + 1.05;
    strokes.push([
      [cx + 13 * Math.cos(a), cy + 13 * Math.sin(a)],
      [cx + 31 * Math.cos(b), cy + 31 * Math.sin(b)],
    ]);
  }
  for (let q = 15.5; q < 31; q += 2.5)
    strokes.push(circle(cx, cy, q, 0.1 + q * 0.012, 1.7 - q * 0.01, 16));
  for (let q = 36.2; q < 46; q += 2.4)
    strokes.push(
      circle(cx, cy, q, -0.5, 2.0, 24),
      circle(cx, cy, q, 2.8, 3.5, 10),
    );
  strokes.push(
    circle(cx, cy, 24, 3.5, 4.5, 12),
    circle(cx, cy, 21.5, 3.6, 4.3, 10),
  );
  const hex = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i / 6) * 6.2832 - 0.35;
    return [
      cx + 40 * Math.cos(a),
      cy + 40 * Math.sin(a),
      [2.6, 3.5, 3.0, 3.7, 2.8, 3.4][i],
    ];
  });
  return {
    stars: [
      [-103, -45, 2.2],
      [-40, -47, 3.7],
      [-29, -72, 3.0],
      [38, -73, 2.9],
      [50, -47, 3.8],
      [107, -44, 2.0],
      [107, 71, 2.5],
      [-103, 71, 2.7],
      ...hex,
      [cx, cy, 1.3],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 0],
      [8, 9],
      [9, 10],
      [10, 11],
      [11, 12],
      [12, 13],
      [13, 8],
    ],
    strokes,
    box: [-122, -90, 126, 90],
  };
}

function quill() {
  const shaft = spline(
    [
      [-92, 118],
      [-74, 84],
      [-46, 40],
      [-10, -6],
      [30, -52],
      [70, -92],
      [104, -118],
    ],
    false,
    16,
  );
  const N = shaft.length,
    norm = (i) => {
      const a = shaft[Math.max(0, i - 1)],
        b = shaft[Math.min(N - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [
        [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
      ];
    };
  const start = 26,
    r = random(23),
    strokes = [shaft];
  const width = (t, side) =>
    (side > 0 ? 43 : 31) *
    Math.pow(Math.sin(Math.PI * Math.min(1, 0.09 + t * 0.93)), 0.62) *
    (1 - 0.18 * t);
  const splits = { 1: [0.2, 0.47, 0.71], [-1]: [0.33, 0.6] };
  for (const side of [1, -1]) {
    let edge = [];
    for (let i = start * 3; i <= (N - 1) * 3; i++) {
      const q = i / 3,
        j = Math.min(N - 1, Math.floor(q)),
        f = q - j,
        p = between(shaft[j], shaft[Math.min(N - 1, j + 1)], f),
        [t, n] = norm(j),
        k = (q - start) / (N - 1 - start);
      const s = splits[side]
        .map((z) => k - z)
        .find((d) => d > -0.004 && d < 0.05);
      const w =
          width(k, side) *
          (s !== undefined ? 0.55 + (s + 0.004) * 8 : 1) *
          (0.97 + r() * 0.05),
        fwd = w * 0.95;
      const tip = [
        p[0] + n[0] * w * side + t[0] * fwd,
        p[1] + n[1] * w * side + t[1] * fwd,
      ];
      const mid = [
        p[0] + n[0] * w * 0.5 * side + t[0] * fwd * 0.36,
        p[1] + n[1] * w * 0.5 * side + t[1] * fwd * 0.36,
      ];
      if (side > 0 || i % 2) strokes.push(spline([p, mid, tip], false, 4));
      if (s !== undefined && s < 0.005 && edge.length > 2) {
        strokes.push(edge);
        edge = [];
      }
      edge.push(tip);
    }
    strokes.push(edge);
  }
  // nib and the line it is writing
  strokes.push(
    [
      [-92, 118],
      [-88, 101],
      [-79, 88],
    ],
    [
      [-92, 118],
      [-80, 106],
      [-69, 88],
    ],
    [
      [-92, 118],
      [-80, 97],
    ],
  );
  const ink = spline([
    [-92, 118],
    [-78, 124],
    [-66, 112],
    [-60, 124],
    [-48, 112],
    [-42, 124],
    [-28, 110],
    [-24, 125],
    [-8, 118],
    [14, 120],
    [30, 112],
    [36, 124],
    [62, 118],
    [96, 121],
  ]);
  strokes.push(ink);
  const S = (i) => shaft[i];
  return {
    stars: [
      [...S(0), 1.6],
      [...S(28), 3.2],
      [...S(52), 4.0],
      [...S(74), 3.9],
      [106, -121, 1.8],
      // lower vane, split once
      [18, 14, 3.3],
      [70, -38, 2.7],
      [48, -39, 4.1],
      [97, -76, 3.4],
      // upper vane
      [-47, 3, 3.5],
      [-14, -45, 2.9],
      [36, -96, 3.3],
      [76, -120, 3.7],
      // the line it is writing
      [-26, 124, 4.0],
      [34, 119, 3.7],
      [96, 121, 3.0],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [1, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [8, 4],
      [1, 9],
      [9, 10],
      [10, 11],
      [11, 12],
      [12, 4],
      [0, 13],
      [13, 14],
      [14, 15],
    ],
    strokes,
    box: [-110, -150, 140, 142],
  };
}

function plane() {
  const N = [116, -84],
    A = [-112, -22],
    F = [-36, 18],
    K = [-26, 86],
    G = [0, 38],
    E = [58, 72];
  const strokes = [
    [N, A, F, N],
    [F, K, G],
    [N, K],
    [N, G, E, N],
    [K, G],
  ];
  // her CV is on the sheet: ruled lines that follow the fold
  for (let i = 1; i < 8; i++) {
    const t = i / 8.2,
      a = between(A, F, t),
      len = [0.5, 0.62, 0.6, 0.44, 0.64, 0.58, 0.36][i - 1];
    strokes.push([between(a, N, 0.09), between(a, N, 0.09 + len * 0.82)]);
  }
  strokes.push(
    ...hatch(inPoly([F, K, G, N]), (x, y) => clamp(1.1 - (x + 36) / 170), {
      angle: 62,
      gap: 2.5,
    }),
  );
  strokes.push(
    ...hatch(
      inPoly([N, G, E]),
      (x, y) => clamp(0.75 - Math.abs(y - (38 - (x * 122) / 116)) / 60),
      { angle: -49, gap: 3.1 },
    ),
  );
  const trail = spline(
    [
      [-46, 98],
      [-72, 122],
      [-108, 128],
      [-128, 108],
      [-118, 86],
      [-96, 88],
      [-94, 112],
      [-122, 138],
      [-166, 142],
    ],
    false,
    14,
  );
  for (let i = 0; i < trail.length - 3; i += 5)
    strokes.push(trail.slice(i, i + 4));
  return {
    stars: [
      [...N, 1.3],
      [...A, 2.2],
      [...F, 3.0],
      [...K, 2.6],
      [...G, 3.6],
      [...E, 2.3],
      [-88, 126, 4.2],
      [-124, 98, 4.4],
      [-166, 142, 3.6],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 0],
      [2, 3],
      [3, 4],
      [4, 0],
      [4, 5],
      [5, 0],
    ],
    strokes,
    box: [-178, -100, 134, 152],
  };
}

// uncharted: five letters, one star at a time
function hi() {
  const L = [
    [
      [
        [23, 3, 3.4],
        [9, -1, 4],
        [2, 9, 3.6],
        [21, 19, 3.9],
        [15, 31, 4.1],
        [0, 29, 3.2],
      ],
    ],
    [
      [
        [24, 2, 3.8],
        [9, 0, 3.4],
        [1, 15, 4.0],
        [8, 31, 3.7],
        [24, 24, 4.2],
      ],
      [
        [24, 2, 3.8],
        [25, 32, 3.1],
      ],
    ],
    [
      [
        [0, 0, 3.5],
        [12, 23, 4.0],
      ],
      [
        [25, -1, 3.2],
        [12, 23, 4.0],
        [1, 47, 3.0],
      ],
    ],
    [
      [
        [0, -25, 2.7],
        [1, 8, 4.0],
        [0, 32, 3.4],
      ],
      [
        [1, 8, 4.0],
        [14, 0, 3.8],
        [22, 10, 4.2],
        [23, 32, 3.1],
      ],
    ],
    [
      [
        [0, 2, 3.7],
        [1, 32, 3.3],
      ],
      [[0, -14, 2.0]],
    ],
  ];
  const X = [-94, -55, -15, 49, 90],
    stars = [],
    edges = [];
  L.forEach((parts, i) =>
    parts.forEach((p) =>
      p.reduce((prev, [x, y, m]) => {
        const q = [X[i] + x, y - 12 + Math.sin(i * 1.7) * 3];
        let k = stars.findIndex(
          (s) => Math.hypot(s[0] - q[0], s[1] - q[1]) < 1,
        );
        if (k < 0) k = stars.push([...q, m]) - 1;
        if (prev !== null) edges.push([prev, k]);
        return k;
      }, null),
    ),
  );
  return { stars, edges, strokes: [], box: [-110, -56, 108, 54], loose: true };
}
export const figures = {
  envelope: envelope(),
  cat: cat(),
  bridge: bridge(),
  camera: camera(),
  quill: quill(),
  plane: plane(),
  hi: hi(),
};
