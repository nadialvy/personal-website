import { useSyncExternalStore } from "react";

const KEY = "sound-muted";
const VOLUME = 0.7;
// these belong to an exact moment, so they never wait for the audio to start
const IN_SYNC = ["lock", "land", "string", "ring", "meteor"];
const SILENCE =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";
const SILENT = { steer: () => true, stop: () => {} };

const listeners = new Set();
let muted = false;
let ctx = null;
let engine = null;
let code = null;
let askedAt = -Infinity;
let sweeping = SILENT;

try {
  muted = window.localStorage.getItem(KEY) === "true";
} catch {}

const loadCode = () => {
  code ??= import("./soundEngine").catch(() => {
    code = null;
  });
  return code;
};

const start = async () => {
  try {
    ctx ??= new window.AudioContext({ latencyHint: "interactive" });
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    if (engine) return;
    const loaded = await loadCode();
    if (loaded) engine ??= loaded.createEngine(ctx, { volume: VOLUME });
  } catch {}
};

const canStart = () => !muted && !document.hidden && window.AudioContext;

// browsers only allow audio after a click, tap or key press
const unlock = async () => {
  if (!canStart()) return;
  if (!ctx && navigator.userActivation?.isActive === false) return;
  askedAt = performance.now();
  await start();
};

// asking with a silent clip keeps the console clean when the answer is no
const wake = async () => {
  if (!canStart() || ctx) return true;
  try {
    await new Audio(SILENCE).play();
  } catch {
    return false;
  }
  if (canStart()) start();
  return true;
};

const isLive = () =>
  engine && !muted && !document.hidden && ctx.state === "running";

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
    engine?.silence();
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
    if (!(IN_SYNC.includes(event) ? isLive() : ready())) return SILENT;
    if (event !== "theme") return engine.play(event, options);
    sweeping.stop();
    sweeping = engine.sweep(options);
    return sweeping;
  },
  move: (name, value) => {
    if (isLive()) engine.move(name, value);
  },
  wake,
  hush: () => engine?.hush(),
  toggle: () => setMuted(!muted),
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useMuted = () => useSyncExternalStore(subscribe, () => muted);
