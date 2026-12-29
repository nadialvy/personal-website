import { useContext, useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { IntroContext } from "./Intro";
import { getWave } from "./introWave";

gsap.registerPlugin(ScrollTrigger);

const PEN = "85%";

export default function useDrawOnScroll(ref) {
  const ready = useContext(IntroContext);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(ref);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const root = ref.current;
      if (!ready) {
        gsap.set("[data-draw]", { opacity: 0 });
        return;
      }
      const top = (el) =>
        el.offsetTop + Number(el.dataset.at ?? 0) * window.innerHeight;
      const at = (offset) => `top+=${offset} ${PEN}`;

      gsap.utils.toArray("[data-draw='down']").forEach((el) => {
        const wave = getWave(el);
        let drawn = 0;
        let tween;
        const draw = ({ progress }) => {
          if (progress <= drawn) return;
          const delay = drawn ? 0 : (wave?.delay ?? 0);
          drawn = progress;
          tween?.kill();
          tween = gsap.to(el, {
            delay,
            scaleY: drawn,
            duration: 0.6,
            ease: "power2.out",
          });
        };
        gsap.set(el, { scaleY: 0 });
        ScrollTrigger.create({
          trigger: root,
          start: () => at(top(el)),
          end: () => `clamp(${at(top(el) + el.offsetHeight)})`,
          onUpdate: draw,
          onRefresh: draw,
        });
      });

      gsap.utils.toArray("[data-draw='right']").forEach((el) => {
        const wave = getWave(el);
        gsap.fromTo(
          el,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: wave ? 0.7 : 1,
            delay: wave?.delay ?? 0,
            ease: "power2.inOut",
            scrollTrigger: { trigger: root, start: () => at(top(el)) },
          }
        );
      });

      gsap.utils.toArray("[data-draw='fade']").forEach((el) => {
        const wave = getWave(el);
        gsap.fromTo(
          el,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.6,
            delay: wave ? wave.delay + 0.1 : 0.4,
            scrollTrigger: {
              trigger: root,
              start: () => at(top(el) + el.offsetHeight * 0.4),
            },
          }
        );
      });
    });

    return () => mm.revert();
  }, [ref, ready]);
}
