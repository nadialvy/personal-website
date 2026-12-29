import { useRef } from "react";
import { canvasGrid } from "../../constant/canvasGrid";
import useDrawOnScroll from "./useDrawOnScroll";

const toX = (x) => {
  if (x < 0) return `(var(--margin) * ${x})`;
  if (x > 1) return `(100% + var(--margin) * ${(x - 1).toFixed(3)})`;
  return `(100% * ${x})`;
};

const span = ([from, to]) => ({
  left: `calc(${toX(from)})`,
  width: `calc(${toX(to)} - ${toX(from)})`,
});

const rise = ([from, to]) => ({ top: `${from}%`, height: `${to - from}%` });

function Line({ x, y }) {
  const vertical = Array.isArray(y);
  return (
    <div
      data-draw={vertical ? "down" : "right"}
      className={`canvas-line absolute origin-top-left ${
        vertical ? "w-[var(--stroke)]" : "h-[var(--stroke)]"
      }`}
      style={
        vertical
          ? { left: `calc(${toX(x)})`, ...rise(y) }
          : { top: `${y}%`, ...span(x) }
      }
    />
  );
}

function Tile({ x, y, fill, shape }) {
  return (
    <div
      data-draw="fade"
      className={`canvas-tile canvas-tile--${fill} absolute overflow-hidden pointer-events-auto`}
      style={{ ...span(x), ...rise(y) }}
    >
      {shape && <span className={`canvas-shape canvas-shape--${shape}`} />}
    </div>
  );
}

export function GridLayer({ name, className = "inset-y-0" }) {
  const ref = useRef(null);
  useDrawOnScroll(ref);
  const { lines, tiles } = canvasGrid[name];

  return (
    <div
      ref={ref}
      className={`canvas-grid absolute inset-x-0 pointer-events-none invisible lg:visible ${className}`}
      aria-hidden="true"
    >
      {tiles.map((tile, i) => (
        <Tile key={i} {...tile} />
      ))}
      {lines.map((line, i) => (
        <Line key={i} {...line} />
      ))}
    </div>
  );
}

export function SectionLine({ label }) {
  const ref = useRef(null);
  useDrawOnScroll(ref);

  return (
    <div
      ref={ref}
      className="absolute top-0 inset-x-0 h-0 pointer-events-none"
      aria-hidden="true"
    >
      <div className="absolute top-0 left-1/2 w-screen -translate-x-1/2">
        <div
          data-draw="right"
          className="canvas-line h-[var(--stroke)] origin-left"
        />
      </div>
      <span
        data-draw="fade"
        className="canvas-label hidden xl:block absolute right-full top-3 mr-4 text-[12px] whitespace-nowrap"
      >
        {label}
      </span>
    </div>
  );
}

export function CanvasSection({ name, label, className = "", children }) {
  return (
    <div className={`relative w-full ${className}`}>
      <GridLayer name={name} />
      <SectionLine label={label} />
      {children}
    </div>
  );
}
