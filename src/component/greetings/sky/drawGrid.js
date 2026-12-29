import { TAU, clamp, ease, lerp, smooth, strokeLine } from "./helpers";

const BASE = 0.14;
const RAD = Math.PI / 180;
const COLUMN = 3;

// page columns curl around the pole, rows pivot into hour lines
const drawBend = (c, sky) => {
  const { width, height, poleY, lead, step, pageStep, stroke } = sky;
  const { isPhone, isDark, progress: m } = sky;
  const up = -poleY;
  const down = height - poleY;
  const reach = Math.hypot(width / 2, Math.max(poleY - lead, down)) + 40;
  const count = Math.ceil(reach / step);
  const glow = (isDark ? 0.26 : 0.2) * Math.sin(Math.PI * m) ** 0.8;
  const alpha = BASE + glow;

  for (let i = 1; i <= count; i++) {
    const isColumn = i === COLUMN;
    const e = ease(clamp(m * (1.04 + count * 0.035) - i * 0.035));
    const start = pageStep * i - (isColumn ? stroke / 2 : 0);
    const radius = lerp(start, step * i, e);
    const half = (Math.PI * radius) / 2;
    if (isPhone && radius > width && m < 0.02) continue;

    const enter = isColumn ? 1 : smooth(0.02 + i * 0.01, 0.16 + i * 0.01, m);
    const settle = isColumn ? 1 : 1 - 0.38 * e;

    for (const side of [-1, 1]) {
      if (isColumn && !isPhone) {
        // the straight page column runs down until it touches the ring
        const top = lead + up;
        c.globalAlpha = BASE;
        c.beginPath();
        c.moveTo(side * radius, 0);
        c.lineTo(side * radius, top);
        c.bezierCurveTo(
          side * radius,
          top - lead * 0.55,
          side * start,
          up + lead * 0.45,
          side * start,
          up,
        );
        c.stroke();
      }
      for (const way of [-1, 1]) {
        const doubled = isColumn && !isPhone && way < 0;
        c.globalAlpha =
          alpha * enter * settle * (doubled ? smooth(0, 0.12, e) : 1);
        const isStraight = e < 0.002;
        const bend = radius / Math.max(e, 0.002);
        const angle = half / bend;
        c.beginPath();
        if (isStraight) {
          c.moveTo(side * radius, 0);
          c.lineTo(side * radius, way * half);
        } else {
          const from = side > 0 ? 0 : Math.PI;
          c.arc(
            side * (radius - bend),
            0,
            bend,
            from,
            from + side * way * angle,
            side * way < 0,
          );
        }
        c.stroke();

        // the part not yet curled still runs to the edge of the page
        const tail = isStraight ? 1 : 1 - smooth(0.3, 0.85, e);
        if (tail < 0.01) continue;
        const x = isStraight
          ? side * radius
          : side * (radius - bend * (1 - Math.cos(angle)));
        const y = way * (isStraight ? half : bend * Math.sin(angle));
        const sin = isStraight ? 0 : Math.sin(angle);
        const cos = isStraight ? 1 : Math.cos(angle);
        const room = (way < 0 ? -up : down) - Math.abs(y);
        const length = Math.min(
          Math.abs(x) / Math.max(1e-4, sin),
          Math.max(0, room / Math.max(0.2, cos)),
        );
        c.globalAlpha *= tail;
        strokeLine(c, x, y, x - side * sin * length, y + way * cos * length);
      }
    }
  }

  for (let i = -2; i <= 3; i++) {
    const e = ease(clamp(m * 1.25 - 0.06 - Math.abs(i) * 0.035));
    const far = width + height;
    const gap = e * (i % 3 === 0 ? step * 0.16 : step);
    c.save();
    c.translate(0, i * pageStep * (1 - e));
    c.rotate((i * Math.PI * e) / 6);
    c.globalAlpha = alpha * smooth(0.03, 0.2, m) * (1 - 0.38 * e);
    strokeLine(c, -far, 0, -gap, 0);
    strokeLine(c, gap, 0, far, 0);
    c.restore();
  }
};

const drawRing = (c, sky) => {
  const { height, poleY, lead, ring, step, isPhone, isDark, ink } = sky;
  const shown = smooth(0.82, 1, sky.progress);
  if (!shown) return;

  const thick = isPhone ? 3 : 3.5;
  const outer = ring + thick;
  const sweep = shown * 360;
  const angleOf = (degree) => (degree - 90) * RAD;
  const point = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  // the ring breaks where a figure or its name crosses it
  const isClear = (degree) =>
    !sky.isBusy(...point(outer, angleOf(degree) - sky.rotation));
  const arc = (r, from, to) => {
    c.moveTo(...point(r, angleOf(from)));
    c.arc(0, 0, r, angleOf(from), angleOf(to));
  };

  c.lineWidth = 1;
  c.globalAlpha = 0.3;
  c.beginPath();
  for (let d = 0; d < sweep; d += 2.5) {
    if (isClear(d + 1.25)) arc(outer, d, d + 2.5);
  }
  c.stroke();

  c.lineWidth = thick;
  c.globalAlpha = isDark ? 0.36 : 0.7;
  c.beginPath();
  for (let d = 0; d < sweep; d += 5) {
    if (isClear(d) && isClear(d + 2.5)) arc(ring + thick / 2, d, d + 2.5);
  }
  c.stroke();

  c.lineWidth = 1;
  c.globalAlpha = 0.34;
  c.beginPath();
  for (let d = 0; d < sweep; d += isPhone ? 5 : 1) {
    if (!isClear(d)) continue;
    const length = d % 15 === 0 ? 9 : d % 5 === 0 ? 5.5 : 3;
    c.moveTo(...point(outer, angleOf(d)));
    c.lineTo(...point(outer + length, angleOf(d)));
  }
  c.stroke();

  c.fillStyle = ink;
  c.globalAlpha = 0.6 * shown;
  c.font = `400 ${isPhone ? 9 : 10}px "Roboto Mono", monospace`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let hour = 0; hour < 24; hour += 2) {
    const a = -Math.PI / 2 - (hour / 24) * TAU + Math.PI / 24;
    const [x, y] = point(outer + (isPhone ? 15 : 21), a);
    const isCut =
      y > height - poleY - 14 || (!isPhone && y < lead - poleY + 14);
    if (!isCut && !sky.isBusy(x, y)) c.fillText(`${hour}h`, x, y);
  }
  if (isPhone) return;
  c.textAlign = "left";
  c.fillText("+60°", 6, -step - 9);
  c.fillText("+30°", 6, -step * 2 - 9);
};

export default function drawGrid(c, sky) {
  c.save();
  c.translate(sky.width / 2, sky.poleY);
  c.lineWidth = sky.stroke;
  c.strokeStyle = sky.ink;
  drawBend(c, sky);
  drawRing(c, sky);
  c.restore();
}
