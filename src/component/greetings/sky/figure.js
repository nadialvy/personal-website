import { figures, random } from "./figures";
import {
  TAU,
  YELLOW,
  clamp,
  convexHull,
  isInside,
  smooth,
  starRadius,
  strokeLine,
} from "./helpers";

const BINS = 14;

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const drawStar = (c, x, y, r, magnitude, isDark) => {
  c.beginPath();
  if (magnitude >= 1.75) {
    c.arc(x, y, r, 0, TAU);
    c.fill();
    return;
  }
  if (isDark) {
    // fine diffraction cross
    const reach = r * 3.4;
    const alpha = c.globalAlpha;
    c.arc(x, y, r, 0, TAU);
    c.fill();
    c.globalAlpha = alpha * 0.55;
    c.lineWidth = 0.7;
    strokeLine(c, x - reach, y, x + reach, y);
    strokeLine(c, x, y - reach, x, y + reach);
    c.globalAlpha = alpha;
    return;
  }
  // printed atlas star
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU - Math.PI / 2;
    const reach = r * (i % 2 ? 0.62 : i % 4 ? 1.28 : 1.9);
    c.lineTo(x + reach * Math.cos(a), y + reach * Math.sin(a));
  }
  c.closePath();
  c.fill();
};

export default function createFigure(id) {
  const { stars, edges, strokes, box, loose } = figures[id];
  const links = stars.map(() => []);
  edges.forEach(([a, b]) => {
    const length = distance(stars[a], stars[b]);
    links[a].push([b, length]);
    links[b].push([a, length]);
  });

  const figure = {
    id,
    box,
    stars,
    x: 0,
    y: 0,
    scale: 1,
    angle: 0,
    label: null,
    world: [],
    isAwake: false,
    glow: 0,
  };
  let hull = [];
  let distances = [];
  let end = 1;
  let front = 0;
  let engraved = 0;
  let bins = null;

  const measureFrom = (first) => {
    const found = stars.map(() => Infinity);
    const visit = (i, travelled) => {
      if (travelled >= found[i]) return;
      found[i] = travelled;
      links[i].forEach(([j, length]) => visit(j, travelled + length));
    };
    visit(first, 0);
    return found;
  };

  figure.place = ({ x, y, scale, angle, label }) => {
    Object.assign(figure, { x, y, scale, angle, label });
    figure.world = stars.map(([u, v]) => [
      x + scale * (u * Math.cos(angle) - v * Math.sin(angle)),
      y + scale * (u * Math.sin(angle) + v * Math.cos(angle)),
    ]);
    hull = convexHull(figure.world.filter((_, i) => links[i].length));
  };

  // measure along the lines from where the light touched the figure
  figure.start = (point = figure.world[0]) => {
    let first = 0;
    let best = Infinity;
    figure.world.forEach((star, i) => {
      const d = distance(star, point);
      if (d >= best || !links[i].length) return;
      best = d;
      first = i;
    });

    if (loose) {
      const left = Math.min(...stars.map(([x]) => x));
      distances = stars.map(([x]) => (x - left) * 1.6);
    } else {
      distances = measureFrom(first);
      const furthest = Math.max(...distances.filter(Number.isFinite));
      distances = distances.map((d) =>
        Number.isFinite(d) ? d : furthest * 0.8,
      );
    }
    const middles = edges.map(
      ([a, b]) =>
        (distances[a] + distances[b] + distance(stars[a], stars[b])) / 2,
    );
    end = Math.max(...distances, ...middles) + 30;

    const next = random(4);
    const from = stars[first];
    const reach = Math.max(1, ...strokes.map(([p]) => distance(p, from)));
    bins = Array.from({ length: BINS }, () => new Path2D());
    strokes.forEach((points) => {
      const order = (distance(points[0], from) / reach) * 0.85 + next() * 0.15;
      const bin = bins[Math.floor(clamp(order, 0, 0.999) * BINS)];
      points.forEach(([x, y], i) => (i ? bin.lineTo(x, y) : bin.moveTo(x, y)));
    });
  };

  figure.wake = (point) => {
    figure.isAwake = true;
    if (figure.glow > 0.05) return;
    front = 0;
    engraved = 0;
    figure.start(point);
  };

  figure.showStill = (glow) => {
    if (!bins) figure.start();
    front = end;
    engraved = 1;
    figure.glow = glow;
  };

  figure.tick = (dt, { onStar, onComplete }) => {
    if (!figure.isAwake) {
      figure.glow = Math.max(0, figure.glow - dt / 2.3);
      return;
    }
    const before = front;
    figure.glow = Math.min(1, figure.glow + dt * 5);
    front = Math.min(end, front + (dt * end) / (loose ? 1.5 : 1.05));
    if (distances.some((d) => d >= before && d < front)) onStar();
    if (before < end && front === end) onComplete();
    if (front > end * 0.3) engraved = Math.min(1, engraved + dt / 1.25);
  };

  figure.covers = (x, y) => {
    const { label } = figure;
    if (label) {
      const dx = x - figure.x - label[0];
      const dy = y - figure.y - label[1];
      if (dx > -14 && dx < 90 && dy > -12 && dy < 40) return true;
    }
    if (isInside(hull, x, y)) return true;
    return hull.some(([ax, ay], i) => {
      const [bx, by] = hull[(i + 1) % hull.length];
      const length = (bx - ax) ** 2 + (by - ay) ** 2;
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length);
      return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < 11;
    });
  };

  const drawEdge = (c, [a, b], shown, isDark) => {
    const { scale, glow } = figure;
    const [ax, ay, am] = stars[a];
    const [bx, by, bm] = stars[b];
    const length = distance(stars[a], stars[b]);
    const ux = (bx - ax) / length;
    const uy = (by - ay) / length;
    const gapA = Math.min((starRadius(am) + 3) / scale, length * 0.3);
    const gapB = Math.min((starRadius(bm) + 3) / scale, length * 0.3);
    const segment = (from, to) =>
      strokeLine(c, ax + ux * from, ay + uy * from, ax + ux * to, ay + uy * to);

    if (!loose) {
      c.globalAlpha = (isDark ? 0.26 : 0.34) * shown;
      c.lineWidth = 0.9 / scale;
      segment(gapA, length - gapB);
    }
    if (glow <= 0.004) return;
    c.globalAlpha = glow * shown;
    c.lineWidth = (isDark ? 1.25 : 1.35) / scale;
    const fromA = clamp(front - distances[a], 0, length - gapB);
    const fromB = clamp(front - distances[b], 0, length - gapA);
    if (fromA + fromB >= length - gapA - gapB) {
      segment(gapA, length - gapB);
      return;
    }
    if (fromA > gapA) segment(gapA, fromA);
    if (fromB > gapB) segment(length - gapB, length - fromB);
  };

  figure.draw = (c, shown, { ink, isDark }) => {
    if (shown <= 0) return;
    const { x, y, scale, angle, glow } = figure;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
    c.strokeStyle = ink;
    c.lineCap = "round";
    c.lineJoin = "round";

    if (glow > 0.004 && engraved > 0) {
      c.lineWidth = 0.61 / Math.sqrt(scale);
      bins.forEach((bin, i) => {
        const v = clamp(engraved * (BINS + 3) - i, 0, 3) / 3;
        if (!v) return;
        c.globalAlpha = v * glow * (isDark ? 0.6 : 0.72) * shown;
        c.stroke(bin);
      });
    }
    edges.forEach((edge) => drawEdge(c, edge, shown, isDark));

    stars.forEach(([u, v, magnitude], i) => {
      const r = starRadius(magnitude) / scale;
      c.fillStyle = ink;
      c.globalAlpha = shown * (magnitude < 3.2 ? 1 : 0.86);
      drawStar(c, u, v, r, magnitude, isDark);

      const lit =
        glow > 0
          ? glow * smooth(distances[i] - 8, distances[i] + 26, front)
          : 0;
      if (lit <= 0.01) return;
      // the light fills the star from its centre
      const full = Math.max(r * 1.25, 2.1 / scale);
      c.globalAlpha = shown;
      if (!isDark) {
        c.beginPath();
        c.arc(u, v, r + (full + 1 / scale - r) * lit, 0, TAU);
        c.fill();
      }
      c.beginPath();
      c.arc(u, v, full * lit, 0, TAU);
      c.fillStyle = YELLOW;
      c.fill();
    });
    c.restore();
  };

  return figure;
}
