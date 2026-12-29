import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { GridLayer, SectionLine } from "./CanvasGrid";
import SoundToggle from "./SoundToggle";
import Sticker, { Handles, StickerPatterns } from "./Sticker";
import { stickers } from "../../constant/stickers";
import { pickPile } from "../../constant/stickerPiles";
import { sound } from "../../utils/sound";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const measure = () =>
  pickPile(document.documentElement.clientWidth, window.innerHeight);

export default function Footer() {
  const rootRef = useRef(null);
  const pileRef = useRef(null);
  const [{ layout, scale, footerHeight }, setPile] = useState(measure);
  const isStill = reducedMotion.matches;
  const shown = layout.minWidth
    ? stickers
    : stickers.filter(({ extra }) => !extra);

  useLayoutEffect(() => {
    let width = window.innerWidth;
    const onResize = () => {
      // phone toolbars only change the height
      if (window.innerWidth === width && width < 1024) return;
      width = window.innerWidth;
      setPile(measure());
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (reducedMotion.matches) return;
    let active = true;
    let destroy;

    const load = async () => {
      const [{ default: Matter }, { createPile }] = await Promise.all([
        import("matter-js"),
        import("./stickerPhysics"),
      ]);
      if (!active) return;
      destroy = createPile(Matter, {
        root: rootRef.current,
        pile: pileRef.current,
        layout,
        stickers: layout.minWidth
          ? stickers
          : stickers.filter(({ extra }) => !extra),
        onHit: (hit) => sound.play("hit", hit),
      });
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        // without physics the pile just stays where it landed
        load().catch(() => {});
      },
      { rootMargin: "200% 0px" },
    );
    observer.observe(rootRef.current);

    return () => {
      active = false;
      observer.disconnect();
      destroy?.();
    };
  }, [layout]);

  return (
    <div className="relative w-full">
      <SectionLine label="04 contact" />
      <GridLayer name="contact" />
      <footer
        ref={rootRef}
        className="footer"
        style={{ minHeight: `max(100svh, ${footerHeight}px)` }}
      >
        <h2
          className="footer__title"
          data-cursor={isStill ? undefined : "poke me"}
        >
          SAY HI!
          <Handles />
        </h2>
        <div className="lg:hidden absolute top-1 right-1">
          <SoundToggle />
        </div>
        <StickerPatterns />
        <div
          ref={pileRef}
          className="footer__pile"
          style={{ width: layout.width, transform: `scale(${scale})` }}
        >
          {shown.map((sticker, i) => (
            <Sticker
              key={stickers.indexOf(sticker)}
              sticker={sticker}
              rest={layout.rest[i]}
              isStill={isStill}
            />
          ))}
        </div>
      </footer>
    </div>
  );
}
