// Every sound in the game. The bell, punches, breath and feet are built from
// oscillators and noise with Web Audio; the crowd is recorded (see below). The
// voices take any audio context (a live one, or an offline one to render and
// measure them) and an output node, and schedule themselves at a given time.
// createSound() is the live side: one context, made on the first tap of Start
// round, that listens to the fight each frame.

const VOLUME = 0.5;
const KEY = "sparring-partner:sound";

// Seeded noise, so every render of a voice is the same. The sounds share one
// two-second loop.
const NOISE = new WeakMap();
const noise = (ctx, seconds = 2) => {
  const made = NOISE.get(ctx) ?? new Map();
  NOISE.set(ctx, made);
  if (made.has(seconds)) return made.get(seconds);
  const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 22695477;
  for (let i = 0; i < data.length; i += 1) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    data[i] = (seed / 0x3fffffff - 1) * 0.9;
  }
  made.set(seconds, buffer);
  return buffer;
};

const noiseFrom = (ctx, at, length, offset = 0, seconds = 2) => {
  const source = ctx.createBufferSource();
  source.buffer = noise(ctx, seconds);
  source.loop = true;
  source.start(at, offset % seconds);
  if (length) source.stop(at + length + 0.02);
  return source;
};

// Up from silence, an exponential fall, then down to true zero, so nothing clicks.
const strike = (param, at, peak, attack, fall) => {
  param.setValueAtTime(0, at);
  param.linearRampToValueAtTime(peak, at + attack);
  param.exponentialRampToValueAtTime(peak * 1e-4, at + attack + fall);
  param.linearRampToValueAtTime(0, at + attack + fall + 0.005);
  return at + attack + fall + 0.005;
};

const chain = (...nodes) => {
  for (let i = 1; i < nodes.length; i += 1) nodes[i - 1].connect(nodes[i]);
  return nodes.at(-1);
};
const filter = (ctx, type, frequency, Q = 0.7) => new BiquadFilterNode(ctx, { type, frequency, Q });
const gain = (ctx, value = 0) => new GainNode(ctx, { gain: value });

// Master: a modest level, then a limiter that leaves anything under 0.6
// alone and rounds louder peaks off below 0.98, so stacked sounds never clip
// and a single punch keeps its own weight. (The built-in compressor squashed
// lone thuds well under its threshold, so it isn't used.)
const KNEE = 0.6;
const CEILING = 0.98;
const limiterCurve = () => {
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i += 1) {
    const x = 2 * ((i / (curve.length - 1)) * 2 - 1); // the input is halved on the way in
    const over = Math.abs(x) - KNEE;
    curve[i] = over <= 0 ? x : Math.sign(x) * (KNEE + (CEILING - KNEE) * Math.tanh(over / (CEILING - KNEE)));
  }
  return curve;
};

export const createMaster = (ctx, level = VOLUME) => {
  const input = gain(ctx, level / 2);
  chain(input, new WaveShaperNode(ctx, { curve: limiterCurve(), oversample: "2x" }), ctx.destination);
  return input;
};

// The ring bell: a struck brass dome. Partials of a thin bell, not a harmonic
// series, each a slightly detuned pair so the tail shimmers, the high ones
// dying first. The hammer is a short bright tick on top.
const BELL = { pitch: 742, partials: [[1, 1, 4], [1.594, 0.55, 2.9], [2.136, 0.42, 2.1], [2.653, 0.3, 1.6], [3.156, 0.22, 1.2], [4.06, 0.12, 0.75], [5.2, 0.07, 0.45]] };

export const bell = (ctx, out, at, level = 0.32) => {
  const bus = gain(ctx, level);
  bus.connect(out);
  let end = at;
  for (const [ratio, amp, fall] of BELL.partials) {
    for (const detune of [-0.7, 0.7]) {
      const osc = new OscillatorNode(ctx, { frequency: BELL.pitch * ratio + detune * ratio });
      const env = gain(ctx);
      chain(osc, env, bus);
      end = Math.max(end, strike(env.gain, at, amp / 2, 0.0015, fall));
      osc.start(at);
      osc.stop(end + 0.01);
    }
  }
  const tick = gain(ctx);
  chain(noiseFrom(ctx, at, 0.03, 0.31), filter(ctx, "bandpass", 3800, 1.4), tick, bus);
  strike(tick.gain, at, 0.5, 0.001, 0.025);
  return end;
};

// The end of the round: the classic three.
export const bells = (ctx, out, at, level) => Math.max(...[0, 0.34, 0.68].map((t) => bell(ctx, out, at + t, level)));

// A glove landing. A falling sine is the weight, a burst of filtered noise the
// leather. A punch caught on a guard loses most of the slap and sounds duller.
const WEIGHTS = {
  light: { from: 150, to: 68, fall: 0.15, body: 0.55, slap: 0.75 },
  medium: { from: 132, to: 54, fall: 0.24, body: 0.75, slap: 0.85 },
  heavy: { from: 118, to: 42, fall: 0.36, body: 0.95, slap: 0.95 },
};

export const thud = (ctx, out, at, { weight = "medium", guard = false } = {}) => {
  const w = WEIGHTS[weight];
  const osc = new OscillatorNode(ctx, { frequency: w.from });
  osc.frequency.setValueAtTime(w.from, at);
  osc.frequency.exponentialRampToValueAtTime(w.to, at + w.fall * 0.5);
  const body = gain(ctx);
  chain(osc, body, out);
  const end = strike(body.gain, at, w.body * (guard ? 0.8 : 1), 0.002, w.fall);
  osc.start(at);
  osc.stop(end + 0.01);

  const slap = gain(ctx);
  chain(noiseFrom(ctx, at, 0.09, at * 7.3), filter(ctx, "lowpass", guard ? 600 : 2400, 0.8), slap, out);
  strike(slap.gain, at, w.slap * (guard ? 0.6 : 1), 0.001, guard ? 0.05 : 0.06);
  return end;
};

// Air moving past your head: noise through a band that sweeps up and back
// down, crossing the stereo field. side: -1 passes on your left, 1 your right.
export const whoosh = (ctx, out, at, { side = 1, level = 0.5, length = 0.3 } = {}) => {
  const band = filter(ctx, "bandpass", 500, 1.1);
  band.frequency.setValueAtTime(450, at);
  band.frequency.exponentialRampToValueAtTime(2600, at + length * 0.4);
  band.frequency.exponentialRampToValueAtTime(700, at + length);
  const env = gain(ctx);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(level, at + length * 0.4);
  env.gain.linearRampToValueAtTime(0, at + length);
  const pan = new StereoPannerNode(ctx, { pan: -side * 0.6 });
  pan.pan.setValueAtTime(-side * 0.6, at);
  pan.pan.linearRampToValueAtTime(side * 0.8, at + length);
  chain(noiseFrom(ctx, at, length, at * 3.1), band, env, pan, out);
  return at + length;
};

// One breath through the mouth guard. out: the long, lower exhale; in: shorter and higher.
export const breath = (ctx, out, at, { level = 0.1, exhale = true } = {}) => {
  const length = exhale ? 0.42 : 0.3;
  const band = filter(ctx, "bandpass", exhale ? 1100 : 1900, 0.9);
  const env = gain(ctx);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(level, at + length * (exhale ? 0.18 : 0.6));
  env.gain.linearRampToValueAtTime(0, at + length);
  chain(noiseFrom(ctx, at, length, at * 1.7), band, filter(ctx, "lowpass", 3200), env, out);
  return at + length;
};

// A boot on canvas: a soft low pat and a short scuff.
export const step = (ctx, out, at, { level = 0.7, side = 0 } = {}) => {
  const pan = new StereoPannerNode(ctx, { pan: side * 0.4 });
  pan.connect(out);
  const pat = gain(ctx);
  chain(noiseFrom(ctx, at, 0.06, at * 5.9), filter(ctx, "lowpass", 260), pat, pan);
  strike(pat.gain, at, level * 2.2, 0.003, 0.05);
  const scuff = gain(ctx);
  chain(noiseFrom(ctx, at, 0.1, at * 2.3), filter(ctx, "bandpass", 1300, 0.8), scuff, pan);
  scuff.gain.setValueAtTime(0, at);
  scuff.gain.linearRampToValueAtTime(level * 0.25, at + 0.02);
  scuff.gain.linearRampToValueAtTime(0, at + 0.09);
  return at + 0.1;
};

// The crowd is the one thing here that is recorded: noise through filters
// sounded like static. Two loops run the whole time, a boxing-hall crowd and a
// steady cheer, and mood() sets how much of each you hear: hushed and dulled on
// a tell, the cheer up while he's open. groan() is the room wincing at a heavy
// punch you take clean, and cheer() is the shout when he goes down.
// All of it is CC0 from Freesound (public/audio/sparring/CREDITS.txt).
export const MOODS = {
  quiet: { bed: 0, roar: 0, tone: 7000 },
  murmur: { bed: 0.5, roar: 0, tone: 7000 },
  hush: { bed: 0.2, roar: 0, tone: 1500 },
  roar: { bed: 0.55, roar: 0.5, tone: 7000 },
  cheer: { bed: 0.55, roar: 0.75, tone: 7000 },
  warm: { bed: 0.5, roar: 0.3, tone: 7000 },
  low: { bed: 0.32, roar: 0, tone: 4000 },
};

const CROWD_FILES = { bed: "crowd-bed", roar: "crowd-roar", cheer: "crowd-cheer", ouch1: "crowd-ouch-1", ouch2: "crowd-ouch-2", ouch3: "crowd-ouch-3" };
// Each loop file carries this much of itself again on either side, so the loop
// points sit in unbroken sound however much silence the MP3 decoder adds.
const LOOP_PAD = 0.25;

// A gain that moves from wherever it is right now, even halfway through an
// earlier move, so starting over never jumps (a jump is a click).
const holdAt = (param, when) => {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(when);
  else {
    param.cancelScheduledValues(when);
    param.setValueAtTime(param.value, when);
  }
};

// Fetch and decode the recordings. Rejects if any is missing: the game then
// plays without a crowd.
export const loadCrowd = async (ctx, base = "/audio/sparring/") => {
  const names = Object.keys(CROWD_FILES);
  const buffers = await Promise.all(
    names.map(async (name) => {
      const response = await fetch(`${base}${CROWD_FILES[name]}.mp3`);
      if (!response.ok) throw new Error(`crowd sound ${name}: ${response.status}`);
      const bytes = await response.arrayBuffer();
      return new Promise((resolve, reject) => ctx.decodeAudioData(bytes, resolve, reject));
    }),
  );
  return Object.fromEntries(names.map((name, i) => [name, buffers[i]]));
};

const NO_CROWD = { mood: () => {}, groan: () => {}, cheer: () => {}, hush: () => {} };

export const crowd = (ctx, out, sounds, at = ctx.currentTime) => {
  const looped = (buffer, to) => {
    const source = new AudioBufferSourceNode(ctx, { buffer, loop: true, loopStart: LOOP_PAD, loopEnd: buffer.duration - LOOP_PAD });
    const level = gain(ctx);
    chain(source, level, to);
    source.start(at, LOOP_PAD);
    return level;
  };
  const tone = filter(ctx, "lowpass", MOODS.quiet.tone);
  tone.connect(out);
  const bed = looped(sounds.bed, tone);
  const roar = looped(sounds.roar, out);
  // One-off reactions, each on its own gain so hush() can fade whatever is still sounding.
  const sounding = new Set();
  const once = (buffer, when, level, rate = 1) => {
    const source = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate });
    const shot = gain(ctx, level);
    chain(source, shot, out);
    sounding.add(shot);
    source.onended = () => sounding.delete(shot);
    source.start(when);
  };
  const ouches = [sounds.ouch1, sounds.ouch2, sounds.ouch3];
  let next = 0;

  return {
    mood: (name, when = ctx.currentTime, pace = 0.25) => {
      const to = MOODS[name];
      bed.gain.setTargetAtTime(to.bed, when, pace);
      roar.gain.setTargetAtTime(to.roar, when, pace);
      tone.frequency.setTargetAtTime(to.tone, when, pace);
    },
    // A different take each time, a little higher or lower, so two in a row are not the same sound.
    groan: (when = ctx.currentTime, level = 0.5) => {
      once(ouches[next % ouches.length], when, level * 1.3, 0.94 + 0.04 * (next % 4));
      next += 1;
    },
    cheer: (when = ctx.currentTime, level = 0.7) => once(sounds.cheer, when, level),
    // Leaving the fight: a cheer still ringing dies with the room.
    hush: (when = ctx.currentTime) => {
      for (const shot of sounding) shot.gain.setTargetAtTime(0, when, 0.12);
    },
  };
};

// What his punches weigh, and yours.
const HEAVY = ["hook", "uppercut", "leadUppercut"];
const weightOf = (type) => (type === "jab" ? "light" : HEAVY.includes(type) ? "heavy" : "medium");

const readOff = () => {
  try {
    return window.localStorage.getItem(KEY) === "off";
  } catch {
    return false;
  }
};
const writeOff = (off) => {
  try {
    window.localStorage.setItem(KEY, off ? "off" : "on");
  } catch {
    // Private mode or storage blocked: the choice lasts for this visit.
  }
};
export const soundIsOff = readOff;

// Breathing quickens and grows as your health drops.
const breathGap = (me) => 0.9 + 2.3 * (me / 100);
const breathLevel = (me) => 0.02 + 0.13 * (1 - me / 100) ** 1.5;
const STEP_GAP = 0.24; // his shuffle lands a foot about this often
// Seconds to fade the whole mix out before the context sleeps, and back in as
// it wakes: stopping or starting mid-waveform clicks.
const FADE = 0.06;

export const createSound = () => {
  let ctx = null;
  let mix = null;
  let room = NO_CROWD;
  let sleeping = 0;
  let off = false;
  let held = false;
  let mood = null;
  let breathIn = 0;
  let exhale = true;
  let stepIn = 0;
  let foot = 1;
  let counted = {};

  const live = () => ctx?.state === "running" && !off && !held;
  const fade = (to) => {
    holdAt(mix.gain, ctx.currentTime);
    mix.gain.linearRampToValueAtTime(to, ctx.currentTime + FADE);
  };
  // Wake or sleep the context to match. iOS also leaves it "interrupted" after a
  // call or the lock screen, and only lets it resume inside a tap, so every tap
  // and key press calls this too.
  const settle = () => {
    if (!ctx || ctx.state === "closed") return;
    const want = !off && !held && !document.hidden;
    clearTimeout(sleeping);
    if (want) {
      if (ctx.state !== "running") ctx.resume().catch(() => {});
      fade(1);
    } else if (ctx.state === "running") {
      fade(0);
      sleeping = setTimeout(() => ctx?.state === "running" && ctx.suspend().catch(() => {}), FADE * 1000 + 40);
    }
  };

  const play = (type, voice, ...args) => {
    counted[type] = (counted[type] ?? 0) + 1;
    voice(ctx, mix, ctx.currentTime, ...args);
  };
  const setMood = (name) => {
    if (name === mood) return;
    mood = name;
    room.mood(name);
  };

  return {
    // Call from a click or key handler: browsers only allow audio after a gesture.
    start: () => {
      off = readOff();
      if (ctx) return settle();
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return;
      try {
        ctx = new Context({ latencyHint: "interactive" });
        mix = gain(ctx);
        mix.connect(createMaster(ctx));
        // The crowd arrives when its recordings have loaded, in whatever mood the fight is in by then.
        const made = ctx;
        loadCrowd(ctx)
          .then((sounds) => {
            if (ctx !== made || ctx.state === "closed") return;
            room = crowd(ctx, mix, sounds);
            if (mood) room.mood(mood);
          })
          .catch((error) => import.meta.env.DEV && console.warn(error));
        document.addEventListener("visibilitychange", settle);
        window.addEventListener("pointerup", settle);
        window.addEventListener("keydown", settle);
        if (import.meta.env.DEV) window.__sound = { ctx: () => ctx, counted: () => counted };
        settle();
      } catch {
        ctx = null;
      }
    },
    setOff: (next) => {
      off = next;
      writeOff(next);
      settle();
    },
    // The fight is paused: hold the room where it is.
    hold: (next) => {
      held = next;
      settle();
    },
    mood: (name) => {
      if (name === "quiet") room.hush();
      setMood(name);
    },
    bell: (triple) => live() && play(triple ? "bells" : "bell", triple ? bells : bell),
    // Once a frame. scene: { intro, corner } from the fight's own clock.
    frame: (f, dt, { intro = false, corner = false } = {}) => {
      if (!live()) return;
      for (const e of f.events) {
        if (e.type === "slipped") play("whoosh", whoosh, { side: f.verdict === "slipRight" ? -1 : 1 });
        else if (e.type === "blocked") play("thud", thud, { weight: "light", guard: true });
        else if (e.type === "guarded") play("thud", thud, { weight: "light", guard: true });
        else if (e.type === "hurt") {
          play("thud", thud, { weight: weightOf(e.attack.punch), guard: e.half });
          // The room only winces at the big ones: a hook or an uppercut you took clean.
          if (!e.half && HEAVY.includes(e.attack.punch)) room.groan(ctx.currentTime, 0.55);
        } else if (e.type === "land") play("thud", thud, { weight: e.lucky ? "light" : f.punching?.type === "jab" ? "medium" : "heavy" });
        else if (e.type === "dodged") play("whoosh", whoosh, { side: e.hand === "left" ? -1 : 1, level: 0.3, length: 0.22 });
        else if (e.type === "over") {
          play("bells", bells);
          if (e.result === "beaten") room.groan(ctx.currentTime, 0.6);
          else if (e.result === "down") room.cheer();
        }
      }
      // Punching too early with him standing there: he covers up and it lands on his gloves.
      if (f.events.some((e) => e.type === "early") && !f.events.some((e) => e.type === "dodged")) {
        play("thud", thud, { weight: "light", guard: true });
      }

      const fighting = !intro && !corner && !f.result;
      setMood(
        corner ? "low"
          : intro ? "murmur"
          : f.result === "down" ? "cheer"
          : f.result === "points" ? "warm"
          : f.result ? "low"
          : f.phase === "open" ? "roar"
          : f.phase === "tell" || f.phase === "throw" ? "hush"
          : "murmur",
      );

      breathIn -= dt;
      if (fighting && breathIn <= 0) {
        play("breath", breath, { level: breathLevel(f.me), exhale });
        breathIn = breathGap(f.me) * (exhale ? 0.45 : 0.55);
        exhale = !exhale;
      }
      stepIn -= dt;
      if (fighting && f.phase === "circle" && stepIn <= 0) {
        play("step", step, { side: foot });
        foot = -foot;
        stepIn = STEP_GAP;
      }
    },
    dispose: () => {
      clearTimeout(sleeping);
      document.removeEventListener("visibilitychange", settle);
      window.removeEventListener("pointerup", settle);
      window.removeEventListener("keydown", settle);
      ctx?.close().catch(() => {});
      ctx = null;
      room = NO_CROWD;
    },
  };
};
