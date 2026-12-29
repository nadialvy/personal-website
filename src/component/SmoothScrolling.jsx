"use client";
import { useEffect, useRef } from "react";
import { ReactLenis } from "@studio-freight/react-lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function SmoothScrolling({ children }) {
  const lenisRef = useRef(null);

  // Lenis and ScrollTrigger share one clock
  useEffect(() => {
    const raf = (time) => {
      const lenis = lenisRef.current?.lenis;
      if (!lenis) return;
      lenis.raf(time * 1000);
      ScrollTrigger.update();
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    let active = true;
    document.fonts?.ready.then(() => active && ScrollTrigger.refresh());

    return () => {
      active = false;
      gsap.ticker.remove(raf);
      gsap.ticker.lagSmoothing(500, 33);
    };
  }, []);

  return (
    <ReactLenis
      root
      ref={lenisRef}
      autoRaf={false}
      options={{
        lerp: 0.12,
        wheelMultiplier: 1.1,
        smoothWheel: !reducedMotion.matches,
      }}
    >
      {children}
    </ReactLenis>
  );
}

export default SmoothScrolling;
