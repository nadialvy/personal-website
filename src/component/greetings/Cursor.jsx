import { useContext, useEffect, useRef } from "react";
import gsap from "gsap";
import { ThemeContext } from "../ThemeContext";

export default function Cursor() {
  const { isDark } = useContext(ThemeContext);
  const wrapperRef = useRef(null);
  const cursorRef = useRef(null);
  const circleRef = useRef(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const cursor = cursorRef.current;
    const circle = circleRef.current;

    gsap.set([cursor, circle], { xPercent: -50, yPercent: -50 });

    const dot = { duration: 0.35, ease: "power2.out" };
    const ring = { duration: 0.8, ease: "power3.out" };
    const setters = {
      dotX: gsap.quickTo(cursor, "x", dot),
      dotY: gsap.quickTo(cursor, "y", dot),
      ringX: gsap.quickTo(circle, "x", ring),
      ringY: gsap.quickTo(circle, "y", ring),
    };

    const scaleAnim = gsap
      .timeline({ paused: true })
      .to(cursor, {
        width: 90,
        height: 24,
        borderRadius: 3,
        duration: 0.3,
        opacity: 0.7,
        ease: "power2.out",
      })
      .to(circle, { opacity: 0 }, 0);

    let visible = false;
    const moveCursor = ({ clientX: x, clientY: y }) => {
      const from = visible ? [] : [x];
      const fromY = visible ? [] : [y];
      setters.dotX(x, ...from);
      setters.dotY(y, ...fromY);
      setters.ringX(x, ...from);
      setters.ringY(y, ...fromY);
      if (!visible) {
        visible = true;
        wrapper.style.opacity = 1;
      }
    };

    const toggleTarget = (e) => {
      if (e.target.closest?.(".cursor-target")) {
        scaleAnim.timeScale(1).play();
      } else {
        scaleAnim.timeScale(2).reverse();
      }
    };

    window.addEventListener("mousemove", moveCursor);
    document.addEventListener("mouseover", toggleTarget);

    return () => {
      window.removeEventListener("mousemove", moveCursor);
      document.removeEventListener("mouseover", toggleTarget);
      scaleAnim.kill();
      gsap.killTweensOf([cursor, circle]);
    };
  }, []);

  return (
    <div ref={wrapperRef} style={{ opacity: 0 }} aria-hidden="true">
      <div
        ref={cursorRef}
        className="fixed hidden lg:block top-0 left-0 w-3 h-3 bg-yellow-400 rounded-full pointer-events-none z-[9999]"
      />
      <div
        ref={circleRef}
        className={`fixed hidden lg:block top-0 left-0 w-12 h-12 border rounded-full pointer-events-none z-[9998] ${
          isDark ? "border-white" : "border-black"
        }`}
      />
    </div>
  );
}
