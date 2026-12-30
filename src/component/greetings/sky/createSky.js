import { skyPlates } from "../../../constant/skyPlates";
import { sound } from "../../../utils/sound";
import { FIELD, HIDDEN, createCatalogue } from "./catalogue";
import drawGrid from "./drawGrid";
import createFigure from "./figure";
import { TAU, YELLOW, clamp, ease, smooth, starRadius } from "./helpers";
import { createStarRenderer } from "./starRenderer";

const COLUMN = 448;
const RING_ROOM = 14;
const BEND_SPEED = 0.95;
const RING_CLOSED = 0.97;
const GREETING = 3.4;
const LONG_EXPOSURE = 0.95;

// D major pentatonic, so any two figures sound fine together
const [A2, B2, D3, E3, FS3, A3, B3, D4] = [
  110, 123.5, 146.8, 164.8, 185, 220, 246.9, 293.7,
];
const MOTIFS = {
  gmail: [D3, A3, FS3, A3],
  medium: [B3, A3, FS3, E3],
  cv: [D3, FS3, A3, D4],
  github: [B2, D3, E3, D3],
  linkedin: [A2, E3, A3, E3],
  instagram: [FS3, D3, FS3, B3],
  hi: [D3, E3, FS3, A3, B3],
};

const pickPlate = (width) => {
  if (width < 1024) return "phone";
  if (width < 1360) return "small";
  return width < 1700 ? "medium" : "large";
};

const pad = (n) => String(Math.floor(n)).padStart(2, "0");

const coordinates = ({ x, y }, ring) => {
  const hours = ((Math.atan2(-x, -y) / TAU) * 24 + 24) % 24;
  const reach = Math.hypot(x, y) / ring;
  const degrees = 90 * (reach < 1 ? 1 - reach : 1 / reach - 1);
  const sign = degrees < 0 ? "−" : "+";
  return `${pad(hours)}h ${pad((hours % 1) * 60)}m ${sign}${Math.abs(degrees).toFixed(0)}°`;
};

function createSky(root, renderer) {
  const find = (part) => root.querySelector(`[data-sky='${part}']`);
  const chart = find("chart");
  const starCanvas = find("stars");
  const pole = find("pole");
  const fades = [find("links"), find("legend"), find("note")];
  const c = chart.getContext("2d");
  const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = window.matchMedia("(hover: none)").matches;
  const events = new AbortController();
  const on = (target, name, listener) =>
    target.addEventListener(name, listener, {
      passive: true,
      signal: events.signal,
    });

  const figures = [...root.querySelectorAll("[data-figure]")].map((link) => {
    const figure = createFigure(link.dataset.figure);
    const [hit, frame, name] = link.children;
    return Object.assign(figure, { link, hit, frame, name });
  });
  const greeting = figures.find(({ id }) => id === "hi");

  const lamp = { x: 0, y: 0, toX: 0, toY: 0, power: 0, wanted: 0 };
  const mouse = { x: 0, y: 0, isKnown: false };
  const sky = {
    isPhone: false,
    progress: 0,
    rotation: 0,
    isBusy: (x, y) => figures.some((figure) => figure.covers(x, y)),
  };
  let catalogue = [];
  let plateHeight = 0;
  let pixelRatio = 1;
  let clock = 0;
  let last = 0;
  let trail = 0;
  let isOnPole = false;
  let poleTapUntil = 0;
  let greetUntil = null;
  let meteor = null;
  let nextMeteor = 11;
  let frameId = 0;
  let isOnScreen = false;

  const layout = () => {
    const width = root.clientWidth;
    const height = root.clientHeight;
    const lead = parseFloat(getComputedStyle(root).getPropertyValue("--lead"));
    const key = pickPlate(width);
    const plate = skyPlates[key];
    const isPhone = key === "phone";
    plateHeight = height - lead;
    pixelRatio = Math.min(2, window.devicePixelRatio || 1);

    const k = isPhone ? clamp(width / plate.width, 0.82, 1.75) : 1;
    const tall = isPhone ? k : plateHeight / plate.height;
    const wide = isPhone ? k : clamp(width / plate.width, 0.8, 1.35);
    // short screens get a smaller ring so all of it stays in view
    const fit = isPhone ? k : Math.min(1, tall);
    const poleOffset = isPhone ? plate.pole * k : plateHeight / 2;
    const ring = isPhone
      ? plate.ring * k
      : Math.min(COLUMN, plateHeight / 2 - RING_ROOM);
    const spread = isPhone ? 1 : 1 - (1 - fit) * 0.45;

    Object.assign(sky, {
      width,
      height,
      lead,
      isPhone,
      ring,
      step: ring / 3,
      pageStep: (isPhone ? ring : COLUMN) / 3,
      poleY: lead + poleOffset,
      stroke: pixelRatio >= 2 ? 1.5 : 1,
    });
    [chart, starCanvas].forEach((canvas) => {
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
    });

    figures.forEach((figure) => {
      const { at, scale, tilt = 0, label } = plate.figures[figure.id];
      figure.place({
        x: at[0] * (figure === greeting ? fit : wide * spread),
        y: at[1] * tall,
        scale: scale * fit,
        angle: (tilt * Math.PI) / 180,
        label: label?.map((v) => v * fit),
      });
      if (figure.glow) figure.start();

      const edge = figure === greeting ? 4 : 10;
      const [left, top, right, bottom] = figure.box.map(
        (v) => v * figure.scale,
      );
      [figure.hit, figure.frame].forEach((el) =>
        Object.assign(el.style, {
          left: `${left - edge}px`,
          top: `${top - edge}px`,
          width: `${right - left + edge * 2}px`,
          height: `${bottom - top + edge * 2}px`,
          transformOrigin: `${edge - left}px ${edge - top}px`,
          transform: `rotate(${tilt}deg)`,
        }),
      );
      if (!figure.name) return;
      figure.name.style.left = `${figure.label[0]}px`;
      figure.name.style.top = `${figure.label[1]}px`;
      figure.name.lastElementChild.textContent = coordinates(figure, ring);
    });

    pole.style.left = `${width / 2}px`;
    pole.style.top = `${sky.poleY}px`;

    catalogue = createCatalogue({
      width,
      height: plateHeight,
      pole: poleOffset,
      step: sky.step,
      band: isPhone ? 0.62 * k : 1,
      placed: figures,
    });
    renderer?.upload(
      catalogue,
      figures.flatMap(({ world, stars }) =>
        world.map((point, i) => [...point, stars[i][2]]),
      ),
    );
  };

  const readProgress = () => {
    const { top } = root.getBoundingClientRect();
    const view = window.innerHeight;
    const room = sky.isPhone ? view * 0.75 : sky.height - view * 0.12;
    const skipped = sky.lead * 0.35;
    return clamp((view * 0.94 - top - skipped) / (room - skipped));
  };

  const drawStars = () => {
    if (renderer && !renderer.isLost()) {
      renderer.draw({
        res: [sky.width, sky.height],
        pole: [sky.width / 2, sky.poleY],
        light: [lamp.x, lamp.y],
        dpr: pixelRatio,
        rot: sky.rotation,
        power: lamp.power,
        seen: smooth(0.3, 1, sky.progress),
        time: clock,
        dark: sky.isDark ? 1 : 0,
        trail,
      });
      return;
    }
    c.save();
    c.translate(sky.width / 2, sky.poleY);
    c.rotate(sky.rotation);
    c.fillStyle = sky.ink;
    catalogue.forEach(([x, y, magnitude, , kind]) => {
      if (kind === HIDDEN || magnitude > 7.4) return;
      const r = starRadius(magnitude);
      c.globalAlpha =
        smooth(0.3, 1, sky.progress) * (kind === FIELD ? 0.7 : 0.35);
      c.fillRect(x - r, y - r, r * 2, r * 2);
    });
    c.restore();
  };

  const drawPole = () => {
    const shown = smooth(0.7, 0.95, sky.progress);
    if (!shown) return;
    c.fillStyle = sky.ink;
    c.strokeStyle = sky.ink;
    c.globalAlpha = shown;
    c.beginPath();
    c.arc(0, 0, starRadius(2.1), 0, TAU);
    c.fill();
    c.globalAlpha = 0.4 * shown;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(0, 0, 9, 0, TAU);
    c.stroke();
    if (trail < 0.002) return;
    const from = -Math.PI / 2;
    c.strokeStyle = YELLOW;
    c.globalAlpha = shown;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, 9, from, from + clamp(trail / LONG_EXPOSURE) * TAU);
    c.stroke();
  };

  const drawMeteor = (dt) => {
    if (!meteor) {
      if (isStill || sky.progress < 0.98 || clock < nextMeteor) return;
      const slope = 0.42 + Math.random() * 0.25;
      meteor = {
        t: 0,
        x: sky.width * (0.2 + Math.random() * 0.6),
        y: sky.lead + plateHeight * (0.05 + Math.random() * 0.35),
        angle: Math.random() < 0.5 ? slope : Math.PI - slope,
        length: 260 + Math.random() * 200,
      };
      sound.play("meteor");
    }
    meteor.t += dt / 0.85;
    if (meteor.t >= 1) {
      meteor = null;
      nextMeteor = clock + 38 + Math.random() * 45;
      return;
    }
    const { t, x, y, angle, length } = meteor;
    const head = (1 - (1 - t) ** 2) * length;
    const tail = Math.max(0, head - length * 0.42 * Math.sin(Math.PI * t));
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = sky.ink;
    c.globalAlpha = Math.sin(Math.PI * t) * 0.95;
    c.beginPath();
    c.moveTo(tail, 0);
    c.lineTo(head, 0.95);
    c.lineTo(head, -0.95);
    c.fill();
    c.restore();
  };

  // no cursor on phones: scrolling carries the light from figure to figure
  const carryLight = () => {
    const view = window.innerHeight;
    const { top } = root.getBoundingClientRect();
    const order = [...figures].sort((a, b) => a.y - b.y);
    const first = order[0].y;
    const from = view * 0.42 - sky.poleY - first;
    const passed = clamp(
      (from - top) / Math.max(1, from - (view - sky.height)),
    );
    const y = first + passed * (order.at(-1).y - first);
    let i = 0;
    while (i < order.length - 2 && order[i + 1].y < y) i++;
    const [a, b] = [order[i], order[i + 1]];
    const t = smooth(0.25, 0.75, (y - a.y) / (b.y - a.y));
    lamp.toX = sky.width / 2 + a.x + (b.x - a.x) * t;
    lamp.toY = sky.poleY + a.y + (b.y - a.y) * t;
    lamp.wanted = sky.progress > 0.9 ? 1 : 0;
    const lit = sky.progress > 0.97 ? (t < 0.5 ? a : b) : null;
    figures.forEach((figure) => (figure.isCarried = figure === lit));
  };

  const readMouse = () => {
    if (isTouch || !mouse.isKnown) return;
    lamp.toX = mouse.x;
    lamp.toY = mouse.y - root.getBoundingClientRect().top;
    lamp.wanted = lamp.toY > 0 && lamp.toY < sky.height ? 1 : 0;
    if (lamp.power < 0.02) {
      lamp.x = lamp.toX;
      lamp.y = lamp.toY;
    }
    isOnPole =
      lamp.wanted > 0 &&
      sky.progress > 0.95 &&
      Math.hypot(lamp.toX - sky.width / 2, lamp.toY - sky.poleY) < 22;
  };

  const greetOnce = () => {
    if (greetUntil !== null || sky.progress < 0.985) return;
    const y = root.getBoundingClientRect().top + sky.poleY + greeting.y;
    const view = window.innerHeight;
    if (y > view * 0.1 && y < view * 0.88) greetUntil = clock + GREETING;
  };

  const updateFigure = (figure, dt, cos, sin) => {
    const isNear = figure.isHovered || figure.isCarried;
    const isWanted =
      isNear ||
      figure.isFocused ||
      (figure === greeting && greetUntil !== null && clock < greetUntil);
    if (isWanted && !figure.isAwake) {
      const x = lamp.x - sky.width / 2;
      const y = lamp.y - sky.poleY;
      figure.plucks = 0;
      figure.wake(isNear ? [x * cos + y * sin, y * cos - x * sin] : undefined);
      figure.link.classList.add("is-awake");
    }
    if (!isWanted && figure.isAwake) {
      figure.isAwake = false;
      figure.link.classList.remove("is-awake");
      sound.hush();
    }
    if (isStill) {
      figure.showStill(isWanted || figure === greeting ? 1 : 0.42);
    } else {
      figure.tick(dt, {
        onStar: () => {
          // scrolling on a phone wakes figures often, so only their end rings
          if (figure.isCarried) return;
          const motif = MOTIFS[figure.id];
          const note = motif[figure.plucks % motif.length];
          if (sound.play("star", { note }) === true) figure.plucks++;
        },
        onComplete: () => sound.play("figure", { note: MOTIFS[figure.id][0] }),
      });
    }
    const x = sky.width / 2 + figure.x * cos - figure.y * sin;
    const y = sky.poleY + figure.x * sin + figure.y * cos;
    figure.link.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };

  const draw = (dt) => {
    clock += dt;
    if (isStill) {
      sky.progress = 1;
    } else {
      const before = sky.progress;
      // capped, so a fast scroll still shows the lines bending
      const step = (readProgress() - sky.progress) * (1 - Math.exp(-dt * 11));
      sky.progress = clamp(
        sky.progress + clamp(step, -dt * BEND_SPEED, dt * BEND_SPEED),
      );
      if (sky.progress > 0.9995) sky.progress = 1;
      if (sky.progress < 0.0005) sky.progress = 0;
      if (sky.progress !== before) sound.move("bend", sky.progress);
      if (sky.progress > RING_CLOSED && before <= RING_CLOSED) {
        sound.play("ring");
      }
      sky.rotation =
        -(1 - ease(sky.progress)) * 0.42 + Math.sin(clock * 0.024) * 0.032;
    }
    sky.isDark = document.body.classList.contains("dark");
    sky.ink = sky.isDark ? "#fff" : "#000";
    const cos = Math.cos(sky.rotation);
    const sin = Math.sin(sky.rotation);

    if (isTouch) carryLight();
    const follow = 1 - Math.exp(-dt * (isTouch ? 5 : 16));
    lamp.x += (lamp.toX - lamp.x) * follow;
    lamp.y += (lamp.toY - lamp.y) * follow;
    lamp.power += (lamp.wanted - lamp.power) * (1 - Math.exp(-dt * 6));
    greetOnce();

    const isExposing = !isStill && (isOnPole || clock < poleTapUntil);
    trail = isExposing
      ? Math.min(LONG_EXPOSURE, trail + dt * 0.15)
      : Math.max(0, trail - dt * (0.25 + trail * 1.6));
    if (trail > 0) sound.move("trail", trail);

    figures.forEach((figure) => updateFigure(figure, dt, cos, sin));
    const text = smooth(0.8, 1, sky.progress);
    fades.forEach((el) => (el.style.opacity = text));

    c.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    c.clearRect(0, 0, sky.width, sky.height);
    drawStars();
    drawGrid(c, sky);
    c.save();
    c.translate(sky.width / 2, sky.poleY);
    c.rotate(sky.rotation);
    const shown = smooth(0.62, 0.98, sky.progress);
    const dimmed = 1 - 0.75 * smooth(0.02, 0.3, trail);
    figures.forEach((figure) =>
      figure.draw(c, shown * (figure.isAwake ? 1 : dimmed), sky),
    );
    drawPole();
    c.restore();
    drawMeteor(dt);

    if (!isTouch) return;
    c.globalAlpha = lamp.power;
    c.fillStyle = YELLOW;
    c.beginPath();
    c.arc(lamp.x, lamp.y, 5, 0, TAU);
    c.fill();
    if (!sky.isDark) {
      c.strokeStyle = "#000";
      c.lineWidth = 1;
      c.stroke();
    }
  };

  const tick = (time) => {
    const dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016;
    last = time;
    draw(dt);
    frameId = requestAnimationFrame(tick);
  };

  const updateRunning = () => {
    const shouldRun = isOnScreen && !document.hidden;
    if (shouldRun === Boolean(frameId)) return;
    if (shouldRun) {
      last = 0;
      frameId = requestAnimationFrame(tick);
      return;
    }
    cancelAnimationFrame(frameId);
    frameId = 0;
    sound.hush();
  };

  figures.forEach((figure) => {
    const { link } = figure;
    on(link, "pointerenter", ({ pointerType }) => {
      figure.isHovered = pointerType !== "touch";
    });
    on(link, "pointerleave", () => (figure.isHovered = false));
    on(link, "blur", () => (figure.isFocused = false));
    on(link, "focus", () => {
      if (!link.matches(":focus-visible")) return;
      figure.isFocused = true;
      figure.hit.scrollIntoView({ block: "center" });
    });
  });
  on(window, "pointermove", ({ clientX, clientY, pointerType }) => {
    if (pointerType === "touch") return;
    Object.assign(mouse, { x: clientX, y: clientY, isKnown: true });
    readMouse();
  });
  on(window, "scroll", readMouse);
  on(document.documentElement, "pointerleave", () => {
    mouse.isKnown = false;
    lamp.wanted = 0;
    isOnPole = false;
  });
  on(pole, "click", () => (poleTapUntil = clock + 6));
  on(document, "visibilitychange", updateRunning);

  root.classList.add("is-charted");
  let size = "";
  let resizeTimer;
  const resize = new ResizeObserver(() => {
    if (`${root.clientWidth} ${root.clientHeight}` === size) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measure, 120);
  });
  const measure = () => {
    size = `${root.clientWidth} ${root.clientHeight}`;
    layout();
    draw(0);
  };
  const screen = new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    updateRunning();
  });

  const destroy = () => {
    events.abort();
    resize.disconnect();
    screen.disconnect();
    clearTimeout(resizeTimer);
    cancelAnimationFrame(frameId);
    sound.hush();
    renderer?.destroy();
    root.classList.remove("is-charted");
  };

  try {
    measure();
  } catch (error) {
    destroy();
    throw error;
  }
  resize.observe(root);
  screen.observe(root);
  return destroy;
}

export default async function prepareSky(root) {
  const stars = root.querySelector("[data-sky='stars']");
  const renderer = await createStarRenderer(stars);
  return () => createSky(root, renderer);
}
