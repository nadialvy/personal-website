import gsap from "gsap";

const SPREAD = 0.22;
const FOLLOW = 0.1;

let wave = null;

export const openWave = ({ x, y }, speed) => {
  const reach = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );
  wave = { x, y, reach, speed };
};

export const closeWave = () => {
  wave = null;
};

export const getWave = (el) => {
  if (!wave) return null;
  const rect = el.getBoundingClientRect();
  if (rect.top > window.innerHeight || rect.bottom < 0) return null;

  const dx = Math.max(rect.left - wave.x, 0, wave.x - rect.right);
  const dy = Math.max(rect.top - wave.y, 0, wave.y - rect.bottom);
  const distance = Math.min(Math.hypot(dx, dy) / wave.reach, 1);
  return { delay: (distance * SPREAD) / wave.speed, speed: wave.speed };
};

export const revealContent = () => {
  const timeline = gsap.timeline();
  document.querySelectorAll("[data-wave]").forEach((el) => {
    const hit = getWave(el);
    if (!hit) return;
    timeline.fromTo(
      el,
      { opacity: 0 },
      {
        opacity: 1,
        duration: 0.3 / hit.speed,
        ease: "power1.out",
        clearProps: "opacity",
        immediateRender: true,
      },
      hit.delay + FOLLOW / hit.speed
    );
  });
  return timeline;
};
