const { PI, cos, sin, min } = Math;

const around = (count, radius, w, h) =>
  Array.from({ length: count }, (_, i) => {
    const t = (i / count) * PI * 2 - PI / 2;
    const r = radius(i, t);
    return [w / 2 + (cos(t) * r * w) / 2, h / 2 + (sin(t) * r * h) / 2];
  });

const toPath = (points) =>
  `M${points.map((p) => p.map((v) => v.toFixed(1)).join()).join("L")}Z`;

const spokes = (w, h, reach) =>
  [0, 1, 2, 3]
    .map((i) => {
      const x = cos((i * PI) / 4) * w * reach;
      const y = sin((i * PI) / 4) * h * reach;
      return `M${w / 2 - x},${h / 2 - y}L${w / 2 + x},${h / 2 + y}`;
    })
    .join("");

// path: what is drawn, radius or corners: what collides
const shapes = {
  circle: (w, h) => ({ path: toPath(around(90, () => 1, w, h)), radius: 1 }),
  flower: (w, h) => ({
    path: toPath(
      around(160, (_, t) => 0.93 + 0.07 * cos(8 * (t + PI / 2)), w, h),
    ),
    radius: 0.97,
  }),
  burst: (w, h) => ({
    path: toPath(around(32, (i) => (i % 2 ? 0.82 : 1), w, h)),
    radius: 0.95,
  }),
  star: (w, h) => ({
    path: spokes(w, h, 0.4),
    edge: spokes(w, h, 0.4 + 4 / w),
    line: w * 0.2,
    radius: 0.86,
  }),
  ring: (w, h) => ({
    path: toPath(around(90, () => 0.72, w, h)),
    line: w * 0.28,
    radius: 1,
  }),
  pill: (w, h) => {
    const r = h / 2;
    return {
      path: `M${r},0H${w - r}A${r},${r} 0 0 1 ${w - r},${h}H${r}A${r},${r} 0 0 1 ${r},0Z`,
      corners: around(16, () => 1, h, h).map(([x, y]) => [
        x > r ? x + w - h : x,
        y,
      ]),
    };
  },
  block: (w, h) => ({
    path: `M0,0H${w}V${h}H0Z`,
    corners: [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ],
  }),
  ticket: (w, h) => {
    const r = h * 0.16;
    return {
      ...shapes.block(w, h),
      path: `M0,0H${w}V${h / 2 - r}A${r},${r} 0 0 0 ${w},${h / 2 + r}V${h}H0V${h / 2 + r}A${r},${r} 0 0 0 0,${h / 2 - r}Z`,
    };
  },
  hex: (w, h) => {
    const corners = around(6, () => 1, w, h);
    return { path: toPath(corners), corners };
  },
  dome: (w, h) => ({
    path: `M0,${h}A${w / 2},${h} 0 0 1 ${w},${h}Z`,
    corners: Array.from({ length: 13 }, (_, i) => [
      w / 2 - (cos((i / 12) * PI) * w) / 2,
      h - sin((i / 12) * PI) * h,
    ]),
  }),
  quarter: (w, h) => ({
    path: `M0,0A${w},${h} 0 0 1 ${w},${h}H0Z`,
    corners: [
      ...Array.from({ length: 9 }, (_, i) => [
        sin((i / 16) * PI) * w,
        h - cos((i / 16) * PI) * h,
      ]),
      [0, h],
    ],
  }),
};

const centroid = (corners) => {
  let area = 0;
  let x = 0;
  let y = 0;
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length];
    const cross = ax * by - bx * ay;
    area += cross;
    x += (ax + bx) * cross;
    y += (ay + by) * cross;
  });
  return [x / (3 * area), y / (3 * area)];
};

export const getShape = ({ kind, w, h }) => {
  const shape = shapes[kind](w, h);
  return {
    ...shape,
    radius: shape.radius && (min(w, h) / 2) * shape.radius + 2,
    center: shape.corners ? centroid(shape.corners) : [w / 2, h / 2],
  };
};
