import { motion } from "framer-motion";
import { sound, useMuted } from "../../utils/sound";

const waves = [
  "M15.5,9A4.2,4.2 0 0 1 15.5,15",
  "M18.3,6A8.4,8.4 0 0 1 18.3,18",
];

export default function SoundToggle() {
  const isMuted = useMuted();

  return (
    <button
      type="button"
      aria-label={isMuted ? "Turn sound on" : "Turn sound off"}
      data-cursor={isMuted ? "sound on" : "sound off"}
      data-cursor-dot="off"
      onClick={sound.toggle}
      className="p-3 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-yellow-400"
    >
      <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
        <path
          d="M3,9.2H6.6L12,4.8V19.2L6.6,14.8H3Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        >
          {waves.map((d, i) => (
            <motion.path
              key={d}
              d={d}
              initial={false}
              animate={{ opacity: isMuted ? 0 : 1 }}
              transition={{ duration: 0.2, delay: isMuted ? 0 : i * 0.08 }}
            />
          ))}
          <motion.path
            d="M16,9.5L21,14.5M21,9.5L16,14.5"
            initial={false}
            animate={{ opacity: isMuted ? 1 : 0 }}
            transition={{ duration: 0.2 }}
          />
        </g>
      </svg>
    </button>
  );
}
