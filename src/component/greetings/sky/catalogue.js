import { figures, random } from "./figures";
import { TAU, smooth } from "./helpers";

export const FIELD = 0;
export const MILKY = 1;
export const HIDDEN = 2;

const noise = (() => {
  const grid = Array.from({ length: 4096 }, random(77));
  const at = (x, y) => grid[((x & 63) << 6) | (y & 63)];
  const value = (x, y) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const s = smooth(0, 1, x - i);
    const t = smooth(0, 1, y - j);
    const top = at(i, j) * (1 - s) + at(i + 1, j) * s;
    const bottom = at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s;
    return top * (1 - t) + bottom * t;
  };
  return (x, y) =>
    value(x, y) * 0.55 +
    value(x * 2.1 + 9, y * 2.1) * 0.28 +
    value(x * 4.3, y * 4.3 + 5) * 0.17;
})();

// a tilted, slightly bent band with a dark rift down its middle
const milkyWay = (x, y, k) => {
  const tilt = -1.12;
  const along = x * Math.cos(tilt) - y * Math.sin(tilt);
  const across = x * Math.sin(tilt) + y * Math.cos(tilt);
  const bend =
    118 * k +
    46 * k * Math.sin(along / (330 * k)) +
    (noise(along / 150 + 20, 3) - 0.5) * 90 * k;
  const d = across + bend;
  const width =
    (62 + 58 * noise(along / 190 + 4, 11)) *
    k *
    (1 + 0.25 * Math.sin(along / 400));
  const cloud = noise(x / 74 + 31, y / 74 + 17);
  const rift =
    Math.exp(-(((d - 14 * k + (cloud - 0.5) * 70 * k) / (width * 0.26)) ** 2)) *
    smooth(-480 * k, -40 * k, along);
  return (
    Math.exp(-((d / width) ** 2)) *
    (0.3 + 0.95 * smooth(0.28, 0.74, cloud)) *
    (1 - 0.9 * rift)
  );
};

// each star is [x, y, magnitude, seed, kind]
export function createCatalogue({ width, height, pole, step, band, placed }) {
  const next = random(2027);
  const stars = [];
  const far = Math.hypot(width / 2 + 40, Math.max(pole, height - pole) + 60);
  const area = (Math.PI * far * far) / 1e6;

  const spot = () => {
    const r = far * Math.sqrt(next());
    const a = next() * TAU;
    return [r * Math.cos(a), r * Math.sin(a)];
  };

  const nearFigure = (x, y) =>
    placed.some(({ id, x: fx, y: fy, scale, angle }) => {
      const dx = (x - fx) / scale;
      const dy = (y - fy) / scale;
      const u = dx * Math.cos(angle) + dy * Math.sin(angle);
      const v = -dx * Math.sin(angle) + dy * Math.cos(angle);
      const [left, top, right, bottom] = figures[id].box;
      return u > left - 16 && u < right + 16 && v > top - 16 && v < bottom + 16;
    });

  // stars thin out softly around the captions in both bottom corners
  const isCaption = (x, y) => {
    const above = Math.max(0, height - pole - 50 - y);
    const beside = Math.max(
      0,
      Math.min(x + width / 2 - 155, width / 2 - 292 - x),
    );
    return Math.hypot(above, beside) < 90 * next() ** 1.5;
  };

  // keep the text readable
  const isText = (x, y) =>
    placed.some(({ label, x: fx, y: fy }) => {
      if (!label) return false;
      const dx = (x - fx - label[0] - 34) / 58;
      const dy = (y - fy - label[1] - 13) / 27;
      return dx * dx + dy * dy < 0.75 + next() * 0.9;
    }) ||
    [1, 2].some((i) => {
      const top = -step * i - 17;
      return x > 2 && x < 34 && y > top && y < top + 15;
    }) ||
    isCaption(x, y);

  for (let i = 0; i < 1750 * area; i++) {
    const [x, y] = spot();
    // each magnitude is about 2.6 times more common than the last
    let magnitude = 7.3 + Math.log(next()) / Math.log(2.6);
    const density =
      0.28 + 1.1 * smooth(0.28, 0.7, noise(x / 160 + 50, y / 160));
    if (next() > density || isText(x, y)) continue;
    if (magnitude < 2.7) magnitude = 4 + next() * 2;
    if (magnitude < 5.4 && nearFigure(x, y)) magnitude = 5.8 + next();
    stars.push([x, y, magnitude, next(), FIELD]);
  }
  for (let i = 0; i < 64000 * area; i++) {
    const [x, y] = spot();
    if (next() < milkyWay(x, y, band) * 0.55 && !isText(x, y)) {
      stars.push([x, y, 7 + next() * 1.2, next(), MILKY]);
    }
  }
  // too faint to see without the light
  for (let i = 0; i < 2600 * area; i++) {
    const [x, y] = spot();
    if (!isText(x, y)) stars.push([x, y, 6.1 + next() * 1.3, next(), HIDDEN]);
  }
  return stars;
}
