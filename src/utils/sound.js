import { useSyncExternalStore } from "react";

const KEY = "sound-muted";
const VOLUME = 0.7;
const SILENT = { steer: () => true, stop: () => {} };

const listeners = new Set();
let muted = true;
let ctx = null;
let engine = null;
let code = null;
let askedAt = -Infinity;
let sweeping = SILENT;

try {
  muted = window.localStorage.getItem(KEY) !== "false";
} catch {}

const loadCode = () => {
  code ??= import("./soundEngine").catch(() => {
    code = null;
  });
  return code;
};

// browsers only allow audio after a click, tap or key press
const unlock = async () => {
  if (muted || document.hidden || !window.AudioContext) return;
  if (!ctx && navigator.userActivation?.isActive === false) return;
  try {
    ctx ??= new window.AudioContext({ latencyHint: "interactive" });
    askedAt = performance.now();
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    if (engine) return;
    const loaded = await loadCode();
    if (loaded) engine ??= loaded.createEngine(ctx, { volume: VOLUME });
  } catch {}
};

const ready = () =>
  engine &&
  !muted &&
  !document.hidden &&
  (ctx.state === "running" || performance.now() - askedAt < 250);

const onVisibility = () => {
  if (!ctx) return;
  if (!document.hidden) {
    if (!muted) ctx.resume().catch(() => {});
    return;
  }
  // let the sound of an opened link ring out
  setTimeout(() => document.hidden && ctx.suspend().catch(() => {}), 500);
};

["pointerdown", "pointerup", "keydown"].forEach((name) =>
  window.addEventListener(name, unlock, { capture: true, passive: true }),
);
document.addEventListener("visibilitychange", onVisibility);
if (!muted) loadCode();

const setMuted = async (next) => {
  muted = next;
  try {
    window.localStorage.setItem(KEY, String(next));
  } catch {}
  listeners.forEach((listener) => listener());

  if (next) {
    sweeping.stop();
    engine?.setVolume(0);
    setTimeout(() => muted && ctx?.suspend().catch(() => {}), 120);
    return;
  }
  await unlock();
  engine?.setVolume(VOLUME);
  sound.play("press");
};

export const sound = {
  play(event, options) {
    if (!ready()) return SILENT;
    if (event !== "theme") return engine.play(event, options);
    sweeping.stop();
    sweeping = engine.sweep(options);
    return sweeping;
  },
  hush: () => engine?.hush(),
  toggle: () => setMuted(!muted),
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useMuted = () => useSyncExternalStore(subscribe, () => muted);
