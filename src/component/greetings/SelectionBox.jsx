import { motion } from "framer-motion";
import { sound } from "../../utils/sound";

const corners = [
  "-left-[3px] -top-[3px]",
  "-right-[3px] -top-[3px]",
  "-left-[3px] -bottom-[3px]",
  "-right-[3px] -bottom-[3px]",
];

export default function SelectionBox({ children }) {
  return (
    <motion.span
      drag
      dragSnapToOrigin
      onDragStart={() => sound.play("grab")}
      onDragEnd={() => sound.play("release")}
      dragElastic={0.6}
      dragTransition={{ bounceStiffness: 320, bounceDamping: 16 }}
      className="relative inline-block px-2 mx-1 select-none"
      data-cursor="drag me"
      data-selection
    >
      {children}
      <span
        className="absolute inset-0 border border-current pointer-events-none"
        aria-hidden="true"
      >
        {corners.map((corner) => (
          <span
            key={corner}
            className={`absolute w-[6px] h-[6px] bg-yellow-400 border border-current ${corner}`}
          />
        ))}
      </span>
    </motion.span>
  );
}
