import { createContext, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { sound } from "../utils/sound";

const REVEAL_MS = 1200;
const OVAL = 1.25;

export const ThemeContext = createContext({
  isDark: false,
  iconKey: 0,
  toggleTheme: () => {},
});

const revealFrom = (origin) => {
  const rect = origin.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const reachX = Math.max(x, window.innerWidth - x);
  const reachY = Math.max(y, window.innerHeight - y);
  const ry = Math.hypot(reachX / OVAL, reachY);

  return document.documentElement.animate(
    {
      clipPath: [
        `ellipse(0px 0px at ${x}px ${y}px)`,
        `ellipse(${ry * OVAL}px ${ry}px at ${x}px ${y}px)`,
      ],
    },
    {
      duration: REVEAL_MS,
      easing: "cubic-bezier(0.65, 0, 0.35, 1)",
      fill: "both",
      pseudoElement: "::view-transition-new(root)",
    },
  );
};

const holdTransition = () =>
  document.documentElement.animate(
    { opacity: [1, 1] },
    {
      duration: 1000,
      iterations: Infinity,
      pseudoElement: "::view-transition",
    },
  );

const canReveal = () =>
  Boolean(document.startViewTransition) &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function ThemeProvider({ children }) {
  // isDark: where we are heading, pageIsDark: what the DOM shows
  const [isDark, setIsDark] = useState(
    () => window.localStorage.getItem("theme") === "dark",
  );
  const [pageIsDark, setPageIsDark] = useState(isDark);
  const [iconKey, setIconKey] = useState(0);
  const target = useRef(isDark);
  const active = useRef(null);

  useLayoutEffect(() => {
    document.body.classList.toggle("dark", pageIsDark);
    document.body.classList.toggle("light", !pageIsDark);
  }, [pageIsDark]);

  useLayoutEffect(() => {
    window.localStorage.setItem("theme", isDark ? "dark" : "light");
  }, [isDark]);

  const startReveal = (origin) => {
    const next = target.current;
    const run = { steer: null, settled: false };
    active.current = run;
    let oval;
    let hold;
    let sweep;

    const transition = document.startViewTransition(() =>
      flushSync(() => {
        setIsDark(target.current);
        setPageIsDark(next);
      }),
    );

    const reveal = () => {
      oval = revealFrom(origin);
      hold = holdTransition();

      sweep = sound.play("theme", { to: next ? "dark" : "light" });

      run.steer = () => {
        if (run.settled) return;
        const forward = target.current === next;
        oval.updatePlaybackRate(forward ? 1 : -1);
        if (!sweep.steer(forward)) {
          sweep = sound.play("theme", {
            to: target.current ? "dark" : "light",
          });
        }
      };

      oval.onfinish = () => {
        const landed = oval.currentTime > 0 ? next : !next;
        if (landed !== target.current) {
          run.steer();
          oval.play();
          return;
        }
        run.settled = true;
        if (landed === next) {
          hold.cancel();
          return;
        }
        // swap back while the oval is closed, then let the overlay go
        flushSync(() => {
          setPageIsDark(landed);
          setIconKey((key) => key + 1);
        });
        requestAnimationFrame(() => requestAnimationFrame(() => hold.cancel()));
      };

      run.steer();
    };

    transition.ready.then(reveal).catch(() => {});
    transition.finished
      .catch(() => {})
      .then(() => {
        hold?.cancel();
        oval?.cancel();
        active.current = null;
        const landed = document.body.classList.contains("dark");
        if (landed === target.current) return;
        if (run.settled) startReveal(origin);
        else setPageIsDark(target.current);
      });
  };

  const toggleTheme = (origin) => {
    target.current = !target.current;

    if (active.current) {
      setIsDark(target.current);
      active.current.steer?.();
    } else if (origin && canReveal()) {
      startReveal(origin);
    } else {
      sound.play("press");
      setIsDark(target.current);
      setPageIsDark(target.current);
    }
  };

  return (
    <ThemeContext.Provider value={{ isDark, iconKey, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
