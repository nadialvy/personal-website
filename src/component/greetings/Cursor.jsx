import { useEffect, useImperativeHandle, useRef } from "react";
import gsap from "gsap";

const NAME_GAP = 4;

const canHover = () => window.matchMedia("(hover: hover)").matches;

export default function Cursor({ ref, held = false }) {
  const wrapperRef = useRef(null);
  const cursorRef = useRef(null);
  const labelRef = useRef(null);
  const controls = useRef(null);

  useImperativeHandle(
    ref,
    () => ({
      takeOver: (from) => controls.current?.takeOver(from) ?? false,
      hurry: () => controls.current?.hurry(),
    }),
    [],
  );

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const cursor = cursorRef.current;
    const label = labelRef.current;

    gsap.set(cursor, { xPercent: -50, yPercent: -50 });

    const setters = [cursor, label].map((el) => ({
      x: gsap.quickSetter(el, "x", "px"),
      y: gsap.quickSetter(el, "y", "px"),
    }));

    // held: the intro owns the dot, resting: waiting for a first mouse move
    let mode = "held";
    let visible = false;
    let resting = false;
    let mouse = null;
    let glideTween = null;
    const aim = { x: 0, y: 0 };
    const dot = { x: 0, y: 0 };
    let nameText = null;
    let labelShift = 0;

    const place = (x, y) => {
      dot.x = x;
      dot.y = y;
      setters.forEach((set) => set.x(x));
      setters[0].y(y);
      setters[1].y(y + labelShift);
    };

    // the shortest way up or down that clears the name of a link
    const shiftOffName = () => {
      if (!nameText) return 0;
      const name = nameText.getBoundingClientRect();
      const left = dot.x + label.offsetLeft;
      const top = dot.y + label.offsetTop;
      const up = top + label.offsetHeight + NAME_GAP - name.top;
      const down = name.bottom + NAME_GAP - top;
      const isBeside =
        left > name.right + NAME_GAP ||
        left + label.offsetWidth < name.left - NAME_GAP;
      if (isBeside || up <= 0 || down <= 0) return 0;
      return up < down ? -up : down;
    };

    const moveOffName = () => {
      const wanted = shiftOffName();
      if (wanted === labelShift) return;
      const rest = wanted - labelShift;
      labelShift =
        Math.abs(rest) < 0.5
          ? wanted
          : labelShift + rest * (1 - 0.65 ** gsap.ticker.deltaRatio());
      setters[1].y(dot.y + labelShift);
    };
    gsap.ticker.add(moveOffName);

    const findName = (el) => {
      const name = el?.closest(".sky__link")?.querySelector(".sky__name");
      nameText = name ? document.createRange() : null;
      nameText?.selectNodeContents(name);
    };

    const ease = {
      duration: 0.35,
      ease: "power2.out",
      onUpdate: () => mode === "free" && place(aim.x, aim.y),
    };
    const aimX = gsap.quickTo(aim, "x", ease);
    const aimY = gsap.quickTo(aim, "y", ease);
    const aimAt = ({ x, y }) => {
      aimX(x);
      aimY(y);
    };
    const jumpAim = ({ x, y }) => {
      aim.x = x;
      aim.y = y;
      aimX(x, x);
      aimY(y, y);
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
      .to(label, { opacity: 0, duration: 0.15 }, 0);

    const applyTarget = (el) => {
      cursor.style.visibility = el?.closest("[data-cursor-dot='off']")
        ? "hidden"
        : "";
      label.textContent = el?.closest("[data-cursor]")?.dataset.cursor ?? "you";
      findName(el);
      const isOnSky = Boolean(el?.closest(".sky"));
      [cursor, label].forEach((part) =>
        part.classList.toggle("cursor-outline", isOnSky),
      );
      if (el?.closest(".cursor-target")) {
        scaleAnim.timeScale(1).play();
      } else {
        scaleAnim.timeScale(2).reverse();
      }
    };

    const readTarget = () =>
      applyTarget(
        document
          .elementsFromPoint(mouse.x, mouse.y)
          .find((el) => !el.closest("[data-intro]")),
      );

    const glideTo = (point, vars) => {
      const from = { ...dot };
      const path = { t: 0 };
      mode = "glide";
      jumpAim(point);
      glideTween?.kill();
      glideTween = gsap.to(path, {
        ...vars,
        t: 1,
        onUpdate: () =>
          place(
            from.x + (aim.x - from.x) * path.t,
            from.y + (aim.y - from.y) * path.t,
          ),
        onComplete: () => {
          mode = "free";
          if (!resting) readTarget();
        },
      });
    };

    const trackMouse = ({ clientX: x, clientY: y }) => {
      mouse = { x, y };
      if (mode === "held") return;
      if (resting) {
        resting = false;
        glideTo(mouse, { duration: 0.5, ease: "power2.inOut" });
      } else if (visible) {
        aimAt(mouse);
      } else {
        visible = true;
        jumpAim(mouse);
        place(x, y);
        readTarget();
        wrapper.style.opacity = 1;
      }
    };

    const updateTarget = (e) => {
      if (mode !== "free" || resting) return;
      if (e.target === document.documentElement) return;
      applyTarget(e.target);
    };

    // a click can change the label under the mouse
    const refreshLabel = (e) => {
      const el = e.target.closest?.("[data-cursor]");
      if (!el) return;
      requestAnimationFrame(() => mode === "free" && applyTarget(el));
    };

    controls.current = {
      release: () => {
        if (mode === "held") mode = "free";
        else if (mode === "free" && mouse && !resting) readTarget();
      },
      hurry: () => glideTween?.timeScale(4),
      takeOver: ({ x, y, rest, duration }) => {
        if (!canHover() || getComputedStyle(cursor).display === "none") {
          return false;
        }
        visible = true;
        resting = !mouse;
        place(x, y);
        label.textContent = "you";
        wrapper.style.opacity = 1;
        glideTo(mouse ?? rest, { duration, ease: "power3.inOut" });
        return true;
      },
    };

    window.addEventListener("mousemove", trackMouse);
    document.addEventListener("mouseover", updateTarget);
    document.addEventListener("click", refreshLabel);

    return () => {
      window.removeEventListener("mousemove", trackMouse);
      document.removeEventListener("mouseover", updateTarget);
      document.removeEventListener("click", refreshLabel);
      controls.current = null;
      gsap.ticker.remove(moveOffName);
      scaleAnim.kill();
      glideTween?.kill();
      gsap.killTweensOf([cursor, label, aim]);
    };
  }, []);

  useEffect(() => {
    if (!held) controls.current?.release();
  }, [held]);

  return (
    <div ref={wrapperRef} style={{ opacity: 0 }} aria-hidden="true">
      <div
        ref={cursorRef}
        data-dot
        className="fixed hidden lg:block top-0 left-0 w-3 h-3 bg-yellow-400 rounded-full pointer-events-none z-[10001]"
      />
      <div
        ref={labelRef}
        className="fixed hidden lg:block top-2 left-2 px-1.5 py-0.5 bg-yellow-400 text-black text-[11px] leading-tight font-medium font-roboto rounded-sm rounded-tl-none whitespace-nowrap pointer-events-none z-[10001]"
      >
        you
      </div>
    </div>
  );
}
