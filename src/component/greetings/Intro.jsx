import { createContext, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { closeWave, openWave, revealContent } from "./introWave";
import { sound } from "../../utils/sound";

export const IntroContext = createContext(true);

const MAX_WAIT = 3000;
const INVITATION = 4000;
const HANDLES = [
  "-left-[4px] -top-[4px]",
  "-right-[4px] -top-[4px]",
  "-left-[4px] -bottom-[4px]",
  "-right-[4px] -bottom-[4px]",
];

let played = false;

export const shouldPlayIntro = () =>
  !played && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const pageLoaded = () =>
  document.readyState === "complete"
    ? Promise.resolve()
    : new Promise((resolve) =>
        window.addEventListener("load", resolve, { once: true })
      );

const pageVisible = () =>
  document.hidden
    ? new Promise((resolve) =>
        document.addEventListener("visibilitychange", resolve, { once: true })
      )
    : Promise.resolve();

const measure = (word, target) => {
  const box = target.getBoundingClientRect();
  const text = target.firstElementChild.getBoundingClientRect();
  const outer = word.getBoundingClientRect();
  const inner = word.firstElementChild.getBoundingClientRect();
  const scale = text.width / inner.width;
  const pad = { x: text.left - box.left, y: text.top - box.top };
  const offset = { x: inner.left - outer.left, y: inner.top - outer.top };
  const width = box.width / scale;
  const height = box.height / scale;

  return {
    big: {
      frame: {
        x: (window.innerWidth - width) / 2,
        y: (window.innerHeight - height) / 2,
        width,
        height,
      },
      word: { x: pad.x / scale - offset.x, y: pad.y / scale - offset.y },
    },
    small: {
      frame: { x: box.left, y: box.top, width: box.width, height: box.height },
      word: {
        x: pad.x - offset.x * scale,
        y: pad.y - offset.y * scale,
        scale,
      },
    },
  };
};

const roomFor = (space, size, label) =>
  Math.max(0, Math.min(size * 0.035, space - label));

export default function Intro({ cursorRef, onReveal, onDone }) {
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    let cancelled = false;
    const target = document.querySelector("[data-selection]");
    const $ = gsap.utils.selector(rootRef);
    const [paper] = $("[data-paper]");
    const [frame] = $("[data-frame]");
    const [word] = $("[data-word]");
    const [pen] = $("[data-pen]");
    const [label] = $("[data-label]");
    const handles = $("[data-handle]");
    const timelines = [];
    let content = null;
    let speed = 1;
    let ignoreUntil = 0;
    let closeInvitation = null;

    const run = (build) => {
      const timeline = gsap.timeline();
      build(timeline);
      timeline.timeScale(speed);
      timelines.push(timeline);
      return timeline;
    };

    // audio needs a gesture, so the visitor starts the drawing
    const invite = () => {
      const isTouch = window.matchMedia("(hover: none)").matches;
      const events = new AbortController();
      const root = rootRef.current;
      const pulse = gsap.to(pen.firstElementChild, {
        scale: 1.5,
        duration: 0.6,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });
      label.textContent = isTouch ? "tap to start" : "click to start";
      root.style.cursor = "pointer";
      gsap.set(pen, { autoAlpha: 1 });

      return new Promise((resolve) => {
        const timer = setTimeout(() => closeInvitation(), INVITATION);
        closeInvitation = () => {
          clearTimeout(timer);
          events.abort();
          pulse.kill();
          gsap.set(pen.firstElementChild, { scale: 1 });
          root.style.cursor = "";
          closeInvitation = null;
          resolve();
        };
        const start = () => {
          ignoreUntil = performance.now() + 450;
          closeInvitation?.();
        };
        const on = (name, listener) =>
          window.addEventListener(name, listener, { signal: events.signal });
        on("pointerdown", (e) => e.pointerType === "mouse" && start());
        on("pointerup", (e) => e.pointerType !== "mouse" && start());
        on("keydown", (e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          start();
        });
      });
    };

    const skip = (e) => {
      if (closeInvitation || e.repeat || performance.now() < ignoreUntil) {
        return;
      }
      speed = 4;
      timelines.forEach((timeline) => timeline.timeScale(speed));
      content?.timeScale(speed);
      cursorRef.current?.hurry();
    };

    const finish = () => {
      played = true;
      gsap.set(frame, { autoAlpha: 0 });
      target.style.visibility = "";
      onDone();
    };

    const play = async () => {
      await Promise.race([
        document.fonts.load('600 100px "Roboto Mono"', "Nadia"),
        wait(1000),
      ]);
      if (cancelled) return;

      const { frame: full, word: wordAt } = measure(word, target).big;
      const drag = { w: 0, h: 0, percent: 0 };
      const draw = () => {
        const width = full.width * drag.w;
        const height = full.height * drag.h;
        gsap.set(frame, { width, height });
        gsap.set(pen, { x: full.x + width, y: full.y + height });
        sound.move("stretch", (drag.w + drag.h) / 2);
        label.textContent = `${Math.round(drag.percent)}%`;
      };
      gsap.set(word, wordAt);
      gsap.set(frame, { x: full.x, y: full.y });
      draw();

      await pageVisible();
      const isAudible = await Promise.race([
        sound.wake(),
        wait(400).then(() => false),
      ]);
      if (cancelled) return;
      if (!isAudible) await invite();
      if (cancelled) return;

      await run((tl) =>
        tl
          .set([frame, pen], { autoAlpha: 1 })
          .to(drag, { w: 0.86, duration: 1, ease: "power2.inOut" }, 0.15)
          .to(drag, { h: 0.8, duration: 1, ease: "power3.inOut" }, 0.15)
          .to(drag, { percent: 90, duration: 1, ease: "power1.inOut" }, 0.15)
          .eventCallback("onUpdate", draw)
      );
      await Promise.race([pageLoaded(), wait(MAX_WAIT)]);
      if (cancelled) return;

      const overshoot = {
        w: 1 + roomFor(full.x, full.width, 52) / full.width,
        h: 1 + roomFor(full.y, full.height, 32) / full.height,
      };
      await run((tl) =>
        tl
          .to(drag, {
            ...overshoot,
            percent: 100,
            duration: 0.26,
            ease: "power2.out",
          })
          .to(drag, { w: 1, h: 1, duration: 0.18, ease: "power2.inOut" })
          .call(() => sound.play("lock"))
          .to(handles, { scale: 1.6, duration: 0.07, ease: "power2.out" })
          .to(handles, { scale: 1, duration: 0.11, ease: "power2.in" })
          .eventCallback("onUpdate", draw)
      );
      if (cancelled) return;

      const { small } = measure(word, target);
      const landed = { duration: 0.8, ease: "expo.inOut" };
      const box = small.frame;
      const spread = () => {
        openWave(
          { x: box.x + box.width / 2, y: box.y + box.height / 2 },
          speed
        );
        content = revealContent();
        gsap.set(paper, { autoAlpha: 0 });
        onReveal();
      };
      const handedOver = cursorRef.current?.takeOver({
        x: full.x + full.width,
        y: full.y + full.height,
        rest: { x: box.x + box.width + 8, y: box.y + box.height + 6 },
        duration: 0.75 / speed,
      });
      if (handedOver) gsap.set(pen, { autoAlpha: 0 });

      target.style.visibility = "hidden";
      await run((tl) =>
        tl
          .to(pen, { autoAlpha: 0, duration: 0.25 }, 0)
          .to(frame, { ...box, ...landed }, 0)
          .to(word, { ...small.word, ...landed }, 0)
          .call(spread, null, 0.5)
          .call(() => sound.play("land"), null, 0.64)
      );
      if (cancelled) return;

      finish();
    };

    play().catch(() => {
      if (cancelled) return;
      onReveal();
      finish();
    });
    const events = ["pointerdown", "keydown", "wheel", "touchstart"];
    events.forEach((name) =>
      window.addEventListener(name, skip, { passive: true })
    );

    return () => {
      cancelled = true;
      closeInvitation?.();
      timelines.forEach((timeline) => timeline.kill());
      closeWave();
      events.forEach((name) => window.removeEventListener(name, skip));
      target.style.visibility = "";
    };
  }, [cursorRef, onReveal, onDone]);

  return (
    <div
      ref={rootRef}
      data-intro
      className="fixed inset-0 z-[10000] overflow-hidden text-ink cursor-none"
      aria-hidden="true"
    >
      <div data-paper className="absolute inset-0 bg-paper" />
      <div
        data-frame
        className="invisible absolute top-0 left-0 border border-current"
      >
        <div className="absolute inset-0 overflow-hidden">
          <div
            data-word
            className="absolute top-0 left-0 origin-top-left whitespace-nowrap leading-none text-[clamp(72px,17vw,240px)]"
          >
            <span className="font-roboto font-semibold">Nadia</span>
          </div>
        </div>
        {HANDLES.map((corner) => (
          <span
            key={corner}
            data-handle
            className={`absolute w-[8px] h-[8px] bg-yellow-400 border border-current ${corner}`}
          />
        ))}
      </div>
      <div data-pen className="invisible absolute top-0 left-0">
        <div className="absolute -left-1.5 -top-1.5 w-3 h-3 rounded-full bg-yellow-400" />
        <div
          data-label
          className="absolute top-2 left-2 px-1.5 py-0.5 whitespace-nowrap bg-yellow-400 text-black text-[11px] leading-tight font-medium font-roboto rounded-sm rounded-tl-none"
        />
      </div>
    </div>
  );
}
