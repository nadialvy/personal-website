const HOLD = 0.12;
const FULL_TRAIL = 0.95;

// D major pentatonic, rising as the lines bend
const STRINGS = [110, 123.5, 146.8, 164.8, 185, 220, 246.9, 293.7, 329.6];

const clamp = (v) => Math.min(1, Math.max(0, v));
const fadeIn = (from, to, v) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};

// a held sound that fades by itself as soon as nobody moves it
const createDrone = (kit, { name, tones, hiss = 0, input = 1 }) => {
  const { ctx, noise, out, drive } = kit;
  const bus = new GainNode(ctx, { gain: kit.trim(name) });
  const level = new GainNode(ctx, { gain: 0 });
  const filter = new BiquadFilterNode(ctx, { type: "lowpass", Q: 0.7 });
  filter.frequency.value = 200;
  const shaper = new WaveShaperNode(ctx, { curve: drive });
  shaper.connect(filter).connect(level).connect(bus).connect(out);

  const voices = tones.map(([frequency, gain]) => {
    const osc = new OscillatorNode(ctx, { frequency });
    const amount = new GainNode(ctx, { gain: gain * input });
    osc.connect(amount).connect(shaper);
    return { osc, amount };
  });
  const sources = voices.map(({ osc }) => osc);
  if (hiss) {
    const air = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
    air.connect(new GainNode(ctx, { gain: hiss })).connect(filter);
    sources.push(air);
  }
  sources.forEach((source) => source.start());
  let endAt = Infinity;

  const glide = (param, value, time = 0.04) => {
    param.cancelScheduledValues(ctx.currentTime);
    param.setTargetAtTime(value, ctx.currentTime, time);
  };
  const endAfter = (seconds) => {
    endAt = ctx.currentTime + seconds;
    sources.forEach((source) => source.stop(endAt));
  };

  return {
    voices,
    filter,
    glide,
    isOver: () => ctx.currentTime >= endAt - 0.01,
    setLevel: (value, time = 0.03, release = 0.05) => {
      glide(level.gain, value, time);
      level.gain.setTargetAtTime(0, ctx.currentTime + HOLD, release);
      endAfter(HOLD + release * 9);
    },
    cut: () => {
      glide(level.gain, 0, 0.008);
      endAfter(0.08);
    },
  };
};

// reads how fast a value moves and keeps one drone alive while it does
const createMotion = (kit, patch, onMove) => {
  const { ctx } = kit;
  let drone = null;
  let last = null;
  let speed = 0;

  return {
    move: (value) => {
      const now = ctx.currentTime;
      const elapsed = last ? now - last.now : Infinity;
      if (elapsed <= 0) return;
      const isFresh = elapsed > HOLD * 2;
      const before = isFresh ? value : last.value;
      if (isFresh) speed = 0;
      else speed += ((value - before) / Math.max(elapsed, 0.008) - speed) * 0.4;
      last = { now, value };
      const getDrone = () => {
        if (!drone || drone.isOver()) drone = createDrone(kit, patch);
        return drone;
      };
      onMove({ value, before, speed, isFresh, now, getDrone });
    },
    cut: () => {
      drone?.cut();
      drone = null;
      last = null;
    },
  };
};

export const MOTIONS = {
  stretch: (kit) =>
    createMotion(
      kit,
      {
        name: "stretch",
        tones: [
          [92, 0.55],
          [184, 0.16],
        ],
        hiss: 0.3,
      },
      ({ value, speed, getDrone }) => {
        const pull = Math.abs(speed);
        if (pull < 0.03) return;
        const drone = getDrone();
        const pitch = 2 ** (value * 0.85);
        drone.voices.forEach(({ osc }, i) =>
          drone.glide(osc.frequency, 92 * (i + 1) * pitch, 0.03),
        );
        drone.glide(drone.filter.frequency, 260 + 640 * clamp(value));
        drone.setLevel(clamp(pull / 1.6) ** 0.6, 0.035);
      },
    ),

  bend: (kit) =>
    createMotion(
      kit,
      {
        name: "bend",
        tones: [
          [73.4, 0.6],
          [73.9, 0.45],
          [146.8, 0.2],
        ],
        hiss: 0.12,
      },
      ({ value, before, speed, getDrone }) => {
        const step = (v) => Math.floor(v * STRINGS.length);
        const [from, to] = [step(before), step(value)];
        if (from !== to) {
          const string = Math.min(to > from ? to - 1 : to, STRINGS.length - 1);
          kit.play("string", { note: STRINGS[string] });
        }
        if (Math.abs(speed) < 0.015) return;
        const drone = getDrone();
        const strain = Math.sin(Math.PI * clamp(value));
        drone.glide(drone.filter.frequency, 190 + 430 * strain, 0.08);
        drone.setLevel(clamp(Math.abs(speed) / 0.5) ** 0.6, 0.06, 0.09);
      },
    ),

  trail: (kit) => {
    let fullSince = null;
    let peak = 0;
    return createMotion(
      kit,
      {
        name: "trail",
        // pairs drift apart slowly, so the chord never repeats itself
        tones: [
          [146.8, 0],
          [147.1, 0],
          [220, 0],
          [220.5, 0],
          [185, 0],
          [329.6, 0],
          [330.3, 0],
        ],
        input: 0.4,
      },
      ({ value, before, isFresh, now, getDrone }) => {
        const open = clamp(value / FULL_TRAIL);
        if (isFresh) peak = 0;
        if (value < before) {
          if (peak < 0.01) return;
          peak = 0;
          getDrone().setLevel(0, 0.28, 0.28);
          return;
        }
        if (open < 0.99) fullSince = now;
        const rest = Math.exp(-Math.max(0, now - fullSince - 1) / 2);
        peak = fadeIn(-0.03, 0.24, open) * rest;
        if (rest < 0.004) return;
        const drone = getDrone();
        [0, 0, 0.12, 0.12, 0.38, 0.62, 0.62].forEach((from, i) =>
          drone.glide(
            drone.voices[i].amount.gain,
            0.16 * fadeIn(from - 0.1, from + 0.3, open),
            0.1,
          ),
        );
        drone.glide(drone.filter.frequency, 280 + 900 * open, 0.1);
        drone.setLevel(peak, 0.12, 0.28);
      },
    );
  },
};
