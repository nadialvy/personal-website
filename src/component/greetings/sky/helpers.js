export const TAU = Math.PI * 2;
export const YELLOW = "#facc15";
export const LIGHT_RADIUS = 190;

export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (from, to, v) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
export const ease = (t) => t * t * t * (t * (6 * t - 15) + 10);

// brighter stars have a lower magnitude
export const starRadius = (magnitude) =>
  0.42 + 3.5 * Math.pow(0.655, magnitude - 1);

export const strokeLine = (c, x0, y0, x1, y1) => {
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
};

export const isInside = (polygon, x, y) => {
  let inside = false;
  let [xj, yj] = polygon.at(-1);
  for (const corner of polygon) {
    const xi = corner[0];
    const yi = corner[1];
    const isCrossed = yi > y ? yj <= y : yj > y;
    if (isCrossed && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
    xj = xi;
    yj = yi;
  }
  return inside;
};

export const convexHull = (points) => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    list.forEach((p) => {
      while (out.length > 1 && cross(out.at(-2), out.at(-1), p) <= 0) out.pop();
      out.push(p);
    });
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
};
