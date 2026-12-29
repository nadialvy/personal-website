const SWEEP = 1.2;
const MAX_VOICES = 8;
const SKY_EVENTS = ["star", "figure", "meteor"];
const MAX_SKY_VOICES = 4;
const GAP = {
  hit: 0.035,
  grab: 0.06,
  release: 0.06,
  card: 0.12,
  open: 0.12,
  press: 0.04,
  star: 0.13,
  figure: 0.5,
};
// loudness trims in dB
const TRIM = {
  hit: -14.9,
  grab: -15.0,
  press: -18.3,
  release: -16.1,
  card: -16.8,
  open: -17.8,
  theme: -23.5,
  star: -27,
  figure: -33,
  meteor: -40,
};

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.min(1, Math.max(0, v));
const curve = (fn) =>
  Float32Array.from({ length: 2049 }, (_, i) => fn(i / 1024 - 1));
const DRIVE = curve((x) => Math.tanh(x * 2.2) / Math.tanh(2.2));
const CEILING = curve((x) => {
  const a = Math.abs(x);
  return a < 0.6 ? x : Math.sign(x) * (0.6 + 0.3 * Math.tanh((a - 0.6) / 0.3));
});

const PATCHES = {
  grab: (v) =>
    v.tone({ f: [150, 215], lp: [1100, 700], dur: 0.09, attack: 0.005 }),
  release: (v) => {
    v.tone({ f: [190, 88], lp: [1000, 350], dur: 0.2, attack: 0.004 });
    v.noise({ filter: "lowpass", freq: 600, dur: 0.035, gain: 0.6 });
  },
  card: (v) => {
    v.tone({ f: [135, 100], lp: [900, 350], dur: 0.17, attack: 0.004 });
    v.noise({ filter: "lowpass", freq: 750, dur: 0.03, gain: 0.6 });
  },
  open: (v) => {
    v.tone({ f: [131, 131], lp: [1000, 400], dur: 0.15, attack: 0.006 });
    v.tone({
      f: [196, 196],
      lp: [1200, 400],
      dur: 0.2,
      attack: 0.006,
      delay: 0.09,
    });
  },
  star: (v, o) =>
    v.tone({
      f: [o.note, o.note],
      lp: [620, 260],
      dur: 0.3,
      attack: 0.009,
    }),
  figure: (v, o) => {
    const soft = { lp: [560, 240], attack: 0.03 };
    v.tone({ ...soft, f: [o.note, o.note], dur: 0.8 });
    v.tone({ ...soft, f: [o.note * 1.5, o.note * 1.5], dur: 0.6, gain: 0.45 });
  },
  meteor: (v) => {
    v.tone({ f: [400, 150], lp: [700, 260], dur: 0.7, attack: 0.12 });
    v.noise({
      filter: "lowpass",
      freq: 700,
      dur: 0.6,
      attack: 0.12,
      gain: 0.5,
    });
  },
  hit: (v, o) => {
    const f = lerp(270, 90, o.size);
    v.tone({
      f: [f, f * 0.68],
      lp: [lerp(1300, 800, o.size), 300],
      dur: lerp(0.09, 0.22, o.size),
      attack: 0.003,
    });
    v.noise({
      filter: "lowpass",
      freq: lerp(1100, 500, o.size),
      dur: 0.03,
      gain: 0.7,
    });
  },
  press: (v) =>
    v.tone({ f: [170, 130], lp: [900, 500], dur: 0.05, attack: 0.003 }),
};

const SWEEP_PATCH = { f: [210, 82], lp: [1100, 260], q: 1, noise: 0.6 };

const noiseBuffer = (ctx) => {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
};

export function createEngine(ctx, { volume = 0.7 } = {}) {
  const master = new GainNode(ctx, { gain: volume });
  const limiter = new DynamicsCompressorNode(ctx, {
    threshold: -14,
    knee: 4,
    ratio: 20,
    attack: 0.002,
    release: 0.09,
  });
  // undoes the compressor's built-in makeup gain
  const makeup = new GainNode(ctx, {
    gain: 10 ** ((-14 * (1 - 1 / 20) * 0.6) / 20),
  });
  const ceiling = new WaveShaperNode(ctx, { curve: CEILING });
  master
    .connect(limiter)
    .connect(makeup)
    .connect(ceiling)
    .connect(ctx.destination);

  const noise = noiseBuffer(ctx);
  const last = {};
  let voices = [];
  let skyVoices = [];

  const trim = (event) => 10 ** (TRIM[event] / 20);

  const voice = (bus, at, pitch) => {
    let end = at;
    const envelope = (start, { dur, attack = 0.002, gain = 1 }) => {
      const env = new GainNode(ctx, { gain: 0 });
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(gain, start + attack);
      env.gain.exponentialRampToValueAtTime(gain * 0.002, start + attack + dur);
      env.gain.linearRampToValueAtTime(0, start + attack + dur + 0.008);
      env.connect(bus);
      end = Math.max(end, start + attack + dur + 0.02);
      return [env, start + attack + dur + 0.02];
    };
    return {
      end: () => end,
      tone: (o) => {
        const start = at + (o.delay ?? 0);
        const [env, stop] = envelope(start, o);
        const lp = new BiquadFilterNode(ctx, {
          type: "lowpass",
          Q: 0.8,
          frequency: o.lp[0],
        });
        lp.frequency.setValueAtTime(o.lp[0], start);
        lp.frequency.exponentialRampToValueAtTime(o.lp[1], start + o.dur);
        lp.connect(env);
        const input = new WaveShaperNode(ctx, { curve: DRIVE });
        input.connect(lp);
        const osc = new OscillatorNode(ctx, { type: "sine" });
        osc.frequency.setValueAtTime(o.f[0] * pitch, start);
        osc.frequency.exponentialRampToValueAtTime(
          o.f[1] * pitch,
          start + o.dur,
        );
        osc.connect(input);
        osc.start(start);
        osc.stop(stop);
      },
      noise: (o) => {
        const start = at + (o.delay ?? 0);
        const [env, stop] = envelope(start, { attack: 0.001, ...o });
        const filter = new BiquadFilterNode(ctx, {
          type: o.filter,
          frequency: o.freq * pitch,
          Q: 0.9,
        });
        filter.connect(env);
        const src = new AudioBufferSourceNode(ctx, {
          buffer: noise,
          loop: true,
        });
        src.connect(filter);
        src.start(start, Math.random() * 0.8);
        src.stop(stop);
      },
    };
  };

  const admit = (event, at) => {
    voices = voices.filter((end) => end > at);
    const tooSoon = at - (last[event] ?? -1) < (GAP[event] ?? 0) - 1e-6;
    if (tooSoon || voices.length >= MAX_VOICES) return false;
    last[event] = at;
    return true;
  };

  const play = (event, o = {}) => {
    const at = ctx.currentTime;
    const isSky = SKY_EVENTS.includes(event);
    skyVoices = skyVoices.filter(({ end }) => end > at);
    if (isSky && skyVoices.length >= MAX_SKY_VOICES) return false;
    if (!admit(event, at)) return false;
    const impact = clamp(o.impact ?? 1);
    const level = event === "hit" ? lerp(0.12, 1, impact ** 1.4) : 1;
    const bus = new GainNode(ctx, { gain: trim(event) * level });
    bus.connect(master);
    // sky notes stay in tune with each other
    const pitch = isSky ? 1 : 2 ** ((Math.random() - 0.5) * 0.09);
    const v = voice(bus, at, pitch);
    PATCHES[event](v, o);
    voices.push(v.end());
    if (isSky) skyVoices.push({ bus, end: v.end() });
    return true;
  };

  const hush = () => {
    skyVoices.forEach(({ bus }) =>
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.04),
    );
    skyVoices = [];
  };

  // progress runs 0..1 with the oval; direction flips on reverse
  const sweep = ({
    to = "dark",
    duration = SWEEP,
    at = ctx.currentTime,
  } = {}) => {
    const p = SWEEP_PATCH;
    const [a, b] = to === "dark" ? [0, 1] : [1, 0];
    const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
    const mix = (pair, t) =>
      pair[0] * (pair[1] / pair[0]) ** lerp(a, b, ease(t));
    const level = (t) => Math.sin(Math.PI * clamp(t)) ** 1.5;

    const bus = new GainNode(ctx, { gain: trim("theme") });
    const env = new GainNode(ctx, { gain: 0 });
    const lp = new BiquadFilterNode(ctx, {
      type: "lowpass",
      Q: p.q,
      frequency: mix(p.lp, 0),
    });
    lp.connect(env).connect(bus).connect(master);
    const input = new WaveShaperNode(ctx, { curve: DRIVE });
    input.connect(lp);
    const osc = new OscillatorNode(ctx, {
      type: "sine",
      frequency: mix(p.f, 0),
    });
    osc.connect(new GainNode(ctx, { gain: 0.6 })).connect(input);
    const hiss = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
    hiss.connect(new GainNode(ctx, { gain: p.noise })).connect(lp);
    const sources = [osc, hiss];
    sources.forEach((s) => s.start(at));

    let origin = { at, t: 0, dir: 1 };
    let endAt = 0;
    const position = (now) =>
      clamp(origin.t + (origin.dir * (now - origin.at)) / duration);
    const params = [
      [env.gain, level],
      [lp.frequency, (t) => mix(p.lp, t)],
      [osc.frequency, (t) => mix(p.f, t)],
    ];

    const schedule = (now) => {
      const left = (origin.dir > 0 ? 1 - origin.t : origin.t) * duration;
      const steps = Math.max(1, Math.ceil(left / 0.01));
      params.forEach(([param, value]) => {
        param.cancelScheduledValues(now);
        param.setValueAtTime(value(origin.t), now);
        for (let i = 1; i <= steps; i++) {
          const dt = (left * i) / steps;
          param.linearRampToValueAtTime(
            value(clamp(origin.t + (origin.dir * dt) / duration)),
            now + dt,
          );
        }
      });
      endAt = now + left;
      sources.forEach((s) => s.stop(endAt + 0.02));
    };
    schedule(at);

    return {
      steer: (forward) => {
        const now = ctx.currentTime;
        const dir = forward ? 1 : -1;
        if (now >= endAt) return false;
        if (dir === origin.dir) return true;
        origin = { at: now, t: position(now), dir };
        schedule(now);
        return true;
      },
      stop: (now = ctx.currentTime) => {
        if (now >= endAt) return;
        params[0][0].cancelScheduledValues(now);
        params[0][0].setValueAtTime(level(position(now)), now);
        params[0][0].linearRampToValueAtTime(0, now + 0.03);
        sources.forEach((s) => s.stop(now + 0.05));
        endAt = now;
      },
    };
  };

  return {
    play,
    hush,
    sweep,
    setVolume: (v) => master.gain.setTargetAtTime(v, ctx.currentTime, 0.015),
  };
}
