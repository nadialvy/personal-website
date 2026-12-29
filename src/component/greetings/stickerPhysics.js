import { getShape } from "./stickerShapes";
import { placeSticker } from "./Sticker";

const STEP = 1000 / 120;
const MAX_SPEED = 42;
const DRAG_FROM = 7;
const FINGER = [8, 16];
const BIGGEST = 372 * 150;

const bodyOptions = {
  restitution: 0.28,
  friction: 0.45,
  frictionAir: 0.012,
  density: 0.001,
  slop: 0.03,
  sleepThreshold: 40,
};

export function createPile(Matter, { root, pile, layout, stickers, onHit }) {
  const { Bodies, Body, Composite, Constraint, Engine, Events, Sleeping } =
    Matter;
  const { width, start, rest } = layout;
  const engine = Engine.create({
    enableSleeping: true,
    positionIterations: 10,
    velocityIterations: 8,
  });
  engine.gravity.y = 1.25;

  const wall = (x, y, w, h) =>
    Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.6 });
  Composite.add(engine.world, [
    wall(width / 2, 98, width + 800, 200),
    wall(-100, -3000, 200, 8000),
    wall(width + 100, -3000, 200, 8000),
  ]);

  const items = [...pile.querySelectorAll(".sticker")].map((el, i) => {
    const { radius, corners, center } = getShape(stickers[i]);
    const [x, y, angle] = start[i];
    const body = radius
      ? Bodies.circle(x, y, radius, bodyOptions)
      : Bodies.fromVertices(
          x,
          y,
          [corners.map(([cx, cy]) => ({ x: cx, y: cy }))],
          bodyOptions,
        );
    Body.setAngle(body, angle);
    const size = Math.min(1, (stickers[i].w * stickers[i].h) / BIGGEST);
    return { el, body, center, size, link: el.matches("a") };
  });
  const itemOf = new Map(items.map((item) => [item.body, item]));

  let inWorld = false;
  let seen = false;
  let frame = 0;
  let last = 0;
  let owed = 0;
  let press = null;

  const draw = () =>
    items.forEach(({ el, body, center }) => {
      const { x, y } = body.position;
      el.style.transform = placeSticker([x, y, body.angle], center);
    });

  const step = () => {
    items.forEach(({ body }) => {
      if (body.isSleeping) return;
      const lean = Math.atan2(Math.sin(body.angle), Math.cos(body.angle));
      Body.setAngularVelocity(
        body,
        body.angularVelocity * 0.985 - lean * 0.0016,
      );
      const { x, y } = body.velocity;
      const speed = Math.hypot(x, y);
      if (speed > MAX_SPEED) {
        const cut = MAX_SPEED / speed;
        Body.setVelocity(body, { x: x * cut, y: y * cut });
      }
    });
    Engine.update(engine, STEP);
  };

  const loop = (now) => {
    owed = Math.min(50, owed + now - last);
    last = now;
    for (; owed >= STEP; owed -= STEP) step();
    draw();
    const moving = items.some(({ body }) => !body.isSleeping);
    frame = seen && moving ? requestAnimationFrame(loop) : 0;
  };

  const wake = () => {
    if (frame || !seen || !inWorld) return;
    last = performance.now();
    owed = 0;
    frame = requestAnimationFrame(loop);
  };

  const enter = () => {
    inWorld = true;
    Composite.add(
      engine.world,
      items.map(({ body }) => body),
    );
  };

  const settle = () => {
    if (inWorld) return;
    items.forEach(({ body }, i) => {
      const [x, y, angle] = rest[i];
      Body.setPosition(body, { x, y });
      Body.setAngle(body, angle);
      Body.setVelocity(body, { x: 0, y: 0 });
      Body.setAngularVelocity(body, 0);
      Sleeping.set(body, true);
    });
    enter();
    draw();
  };

  const wakeAll = () => items.forEach(({ body }) => Sleeping.set(body, false));

  const observer = new IntersectionObserver(
    ([entry]) => {
      seen = entry.isIntersecting;
      if (!inWorld && entry.intersectionRect.height > window.innerHeight * 0.3)
        enter();
      wake();
    },
    { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5] },
  );

  const { top, bottom } = root.getBoundingClientRect();
  if (top < window.innerHeight && bottom > 0) settle();
  else draw();
  observer.observe(root);

  const toWorld = ({ clientX, clientY }) => {
    const box = pile.getBoundingClientRect();
    const scale = box.width / width;
    return {
      x: (clientX - box.left) / scale,
      y: (clientY - box.bottom) / scale,
    };
  };

  const jump = (e) => {
    const from = toWorld(e);
    wakeAll();
    items.forEach(({ body }) => {
      const dx = body.position.x - from.x;
      const distance = Math.hypot(dx, body.position.y - from.y);
      Body.setVelocity(body, {
        x: dx / 90,
        y: -Math.max(5, 15 - distance / 70),
      });
    });
    wake();
  };

  const nearestLink = ({ clientX, clientY }) => {
    for (const reach of FINGER) {
      for (let i = 0; i < 12; i++) {
        const turn = (i / 12) * Math.PI * 2;
        const el = document
          .elementFromPoint(
            clientX + Math.cos(turn) * reach,
            clientY + Math.sin(turn) * reach,
          )
          ?.closest("a.sticker");
        if (el) return items.find((item) => item.el === el);
      }
    }
    return null;
  };

  const onPointerDown = (e) => {
    if (e.button || !inWorld || press?.grip) return;
    const touch = e.pointerType === "touch";
    // browsers may move a touch to a neighbour, trust the point itself
    const target = touch
      ? document.elementFromPoint(e.clientX, e.clientY)
      : e.target;
    const el = target?.closest(".sticker");
    const item = items.find((other) => other.el === el);
    press = {
      item,
      link: item?.link ? item : touch && !item ? nearestLink(e) : null,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: toWorld(e),
      grip: null,
      dragged: false,
    };
    if (item) {
      const { position } = item.body;
      press.hold = {
        x: press.from.x - position.x,
        y: press.from.y - position.y,
      };
    } else if (!touch) jump(e);
  };

  const onPointerMove = (e) => {
    if (!press?.item || press.done || e.pointerId !== press.id) return;
    const { item } = press;
    if (!press.grip) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < DRAG_FROM)
        return;
      press.dragged = true;
      item.el.classList.add("is-held");
      root.setPointerCapture(e.pointerId);
      wakeAll();
      press.grip = Constraint.create({
        pointA: press.from,
        bodyB: item.body,
        pointB: press.hold,
        length: 0.01,
        stiffness: 0.12,
        damping: 0.12,
      });
      Composite.add(engine.world, press.grip);
    }
    const { x, y } = toWorld(e);
    press.grip.pointA = {
      x: Math.min(width - 10, Math.max(10, x)),
      y: Math.min(-10, y),
    };
    Sleeping.set(item.body, false);
    wake();
  };

  const onPointerUp = (e) => {
    if (!press || press.done || e.pointerId !== press.id) return;
    press.done = true;
    if (press.grip) Composite.remove(engine.world, press.grip);
    press.grip = null;
    press.item?.el.classList.remove("is-held");
  };

  // a moving sticker can slip away between press and release
  const onClick = (e) => {
    if (!press || e.detail === 0) return;
    const { link, item, dragged } = press;
    press = null;
    const hit = e.target.closest("a.sticker");
    if (!dragged && hit === (link?.el ?? null)) return;
    if (hit && !item && !link && !dragged) return;
    e.preventDefault();
    if (hit) e.stopPropagation();
    if (link && !dragged) link.el.click();
  };

  const onFocus = (e) => {
    if (!inWorld) settle();
    if (e.target.matches(":focus-visible"))
      e.target.scrollIntoView({ block: "center" });
  };

  const onDragStart = (e) => e.preventDefault();

  Events.on(engine, "collisionStart", ({ pairs }) => {
    pairs.forEach(({ bodyA, bodyB, collision }) => {
      const vx = bodyA.velocity.x - bodyB.velocity.x;
      const vy = bodyA.velocity.y - bodyB.velocity.y;
      const { normal } = collision;
      const impact = (Math.abs(vx * normal.x + vy * normal.y) - 1.5) / 18;
      if (impact <= 0) return;
      const sizes = [bodyA, bodyB].map((body) => itemOf.get(body)?.size ?? 1);
      onHit({ size: Math.min(...sizes), impact: Math.min(1, impact) });
    });
  });

  root.addEventListener("pointerdown", onPointerDown);
  root.addEventListener("click", onClick, true);
  root.addEventListener("focusin", onFocus);
  root.addEventListener("dragstart", onDragStart);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    root.removeEventListener("pointerdown", onPointerDown);
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("focusin", onFocus);
    root.removeEventListener("dragstart", onDragStart);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    items.forEach(({ el, center }, i) => {
      el.classList.remove("is-held");
      el.style.transform = placeSticker(rest[i], center);
    });
    Events.off(engine);
    Engine.clear(engine);
  };
}
