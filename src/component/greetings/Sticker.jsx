import ContactIcon from "./ContactIcon";
import { getShape } from "./stickerShapes";
import socialMediaLinks from "../../constant/socialMediaLink";
import { sound } from "../../utils/sound";

const BORDER = 4;
const skins = {
  ink: {
    fill: "rgb(var(--card))",
    edge: "rgb(var(--paper))",
    text: "rgb(var(--card-ink))",
  },
  paper: {
    fill: "rgb(var(--paper))",
    edge: "rgb(var(--ink))",
    text: "rgb(var(--ink))",
  },
  yellow: { fill: "#facc15", edge: "#000", text: "#000" },
  hatch: { fill: "url(#sticker-hatch)", edge: "rgb(var(--ink))" },
  dots: { fill: "url(#sticker-dots)", edge: "rgb(var(--ink))" },
};
const wide = ["pill", "ticket"];
const textSize = { pill: 46, ticket: 46, flower: 31, burst: 66 };

export const placeSticker = ([x, y, angle], [cx, cy]) =>
  `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${angle.toFixed(4)}rad) translate(${-cx}px,${-cy}px)`;

export const StickerPatterns = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <defs>
      <pattern
        id="sticker-hatch"
        width="14"
        height="14"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-45)"
      >
        <rect width="14" height="14" fill="rgb(var(--paper))" />
        <rect width="14" height="6" fill="rgb(var(--ink))" />
      </pattern>
      <pattern
        id="sticker-dots"
        width="18"
        height="18"
        patternUnits="userSpaceOnUse"
      >
        <rect width="18" height="18" fill="rgb(var(--paper))" />
        <circle cx="9" cy="9" r="4.5" fill="rgb(var(--ink))" />
      </pattern>
    </defs>
  </svg>
);

const Face = ({ w, h }) => (
  <>
    <g fill="rgb(var(--ink))">
      <ellipse cx={w * 0.36} cy={h * 0.4} rx={w * 0.06} ry={h * 0.11} />
      <ellipse cx={w * 0.64} cy={h * 0.4} rx={w * 0.06} ry={h * 0.11} />
    </g>
    <path
      d={`M${w * 0.27},${h * 0.6}Q${w * 0.5},${h * 0.88} ${w * 0.73},${h * 0.6}`}
      fill="none"
      stroke="rgb(var(--ink))"
      strokeWidth={w * 0.065}
      strokeLinecap="round"
    />
  </>
);

export const Handles = () => (
  <span className="sticker__box" aria-hidden="true">
    <i />
    <i />
    <i />
    <i />
  </span>
);

export default function Sticker({ sticker, rest, isStill }) {
  const { contact, kind, w, h, skin, face } = sticker;
  const { path, edge = path, line, center } = getShape(sticker);
  const color = skins[skin];
  const link = socialMediaLinks.find(({ alt }) => alt === contact);
  const Tag = link ? "a" : "div";

  return (
    <Tag
      className="sticker"
      style={{ width: w, height: h, transform: placeSticker(rest, center) }}
      draggable={false}
      {...(link
        ? {
            href: link.href,
            target: "_blank",
            rel: "noreferrer",
            onClick: (e) => !e.defaultPrevented && sound.play("open"),
            "data-cursor": isStill ? "open" : "open or toss",
          }
        : {
            "aria-hidden": true,
            "data-cursor": isStill ? undefined : "toss me",
          })}
    >
      <svg
        className="absolute inset-0 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        {line ? (
          <>
            <path
              d={edge}
              fill="none"
              stroke={color.edge}
              strokeWidth={line + BORDER * 2}
            />
            <path d={path} fill="none" stroke={color.fill} strokeWidth={line} />
          </>
        ) : (
          <path
            d={path}
            fill={color.fill}
            stroke={color.edge}
            strokeWidth={BORDER}
            strokeLinejoin="round"
          />
        )}
        {face && <Face w={w} h={h} />}
      </svg>
      {link && (
        <span
          className={`absolute inset-0 flex items-center justify-center font-roboto font-bold tracking-tight ${
            wide.includes(kind) ? "gap-[0.45em]" : "flex-col gap-[0.25em]"
          }`}
          style={{ color: color.text, fontSize: textSize[kind] ?? 35 }}
        >
          <ContactIcon name={contact} size={wide.includes(kind) ? 66 : 84} />
          {contact}
        </span>
      )}
      <Handles />
    </Tag>
  );
}
