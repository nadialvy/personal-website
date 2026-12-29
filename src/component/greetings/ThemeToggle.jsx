import { useContext, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ThemeContext } from "../ThemeContext";

const rays = [0, 45, 90, 135, 180, 225, 270, 315];
const morph = { duration: 0.7, ease: [0.65, 0, 0.35, 1] };

export default function ThemeToggle() {
  const { isDark, iconKey, toggleTheme } = useContext(ThemeContext);
  const buttonRef = useRef(null);

  // the page itself receives clicks while the reveal runs
  useEffect(() => {
    const onClick = (e) => {
      if (e.target !== document.documentElement) return;
      const { left, right, top, bottom } =
        buttonRef.current.getBoundingClientRect();
      const inside =
        e.clientX >= left &&
        e.clientX <= right &&
        e.clientY >= top &&
        e.clientY <= bottom;
      if (inside && right > left) toggleTheme(buttonRef.current);
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  });

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      data-cursor={isDark ? "lights on" : "lights off"}
      data-cursor-dot="off"
      onClick={(e) => toggleTheme(e.currentTarget)}
      className="p-3 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-yellow-400"
    >
      <svg
        key={iconKey}
        viewBox="0 0 24 24"
        className="w-6 h-6"
        aria-hidden="true"
      >
        <mask id="moon-bite">
          <rect width="24" height="24" fill="white" />
          <motion.circle
            r="7.5"
            fill="black"
            initial={false}
            animate={isDark ? { cx: 16.5, cy: 8 } : { cx: 30, cy: -4 }}
            transition={morph}
          />
        </mask>
        <motion.circle
          cx="12"
          cy="12"
          fill="currentColor"
          mask="url(#moon-bite)"
          initial={false}
          animate={{ r: isDark ? 9 : 4.5 }}
          transition={morph}
        />
        <motion.g
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          initial={false}
          animate={{ opacity: isDark ? 0 : 1 }}
          transition={{ duration: 0.3 }}
        >
          {rays.map((angle) => (
            <line
              key={angle}
              x1="12"
              y1="1.75"
              x2="12"
              y2="4"
              transform={`rotate(${angle} 12 12)`}
            />
          ))}
        </motion.g>
      </svg>
    </button>
  );
}
