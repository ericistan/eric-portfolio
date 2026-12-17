// The rules of one round: plain state and a step function, with no drawing and
// no clock of its own. Times are in seconds, energy is 0 to 100.

// Every number worth tuning by playing.
export const TIMING = {
  round: 30,
  wait: [0.5, 1.25], // between his punches
  firstWait: 1.3,
  contact: 0.14, // throw starts, then the glove arrives
  throw: 0.25,
  openSlip: 1.2,
  openBlock: 0.35,
  slip: 0.5, // how long a slip keeps your head off the line
  slipRecover: 0.16,
  punch: 0.26, // your own punch, during which you can't defend
  land: 0.06,
  hurt: 0.3,
  taunt: 0.65,
  guard: 0.45,
  blockFree: 1.1, // hold a block longer than this and it costs energy
  buffer: 0.2, // a key pressed this early still counts
};

// How many punches he's open for. A slip is the harder read, so it pays more.
const CHANCES = { slip: 3, block: 1 };
const FREEZE = { land: 0.06, hurt: 0.08, block: 0.04 };
const EARLY_COST = 1.5;

// Punching before he's open. One in a while sneaks through; keep doing it and
// he counters, with a much shorter tell than usual. Beating that counter only
// ever earns one punch, so baiting him into it is never the quick way to win.
const WILD = {
  chance: 0.25, // only while he isn't covering up
  damage: 3,
  limit: 2, // more than this many fresh in his mind and he counters
  forget: 1.2, // seconds for him to forget one
  tell: 0.55, // share of the usual tell
  shortest: 0.28,
};
const BLOCK_DRAIN = 5; // per second, past blockFree

// He slips your punches too. Alternate your fists and a counter always lands;
// throw the same one twice running and he usually sees the second coming.
const DODGE = { repeat: 0.6, wild: 0.5, time: 0.34 };

// Every few exchanges he breaks off and circles you before the next one.
const CIRCLE = { every: [2, 4], time: [1.3, 2.1], settle: 0.55 };

// Both gloves up. Stops jabs and crosses without reading which one is coming,
// so it drains from the start and never opens him up. Lean on it and he goes
// round it with hooks and body shots.
const GUARD = {
  stops: ["jab", "cross"],
  drain: 3, // per second, from the moment it goes up
  cost: 1, // per punch it catches
  breather: 1.4, // he resets for at least this long after one is caught
  forget: 6, // seconds for him to forget seeing it
  around: 0.75, // how often he goes round it once he has noticed
};

// What beats each of his punches. Body shots are only stopped by elbows down.
// partial: the block that reads an uppercut correctly but only takes half off it.
export const PUNCHES = {
  jab: { label: "Jab", answers: ["slipRight", "blockRight"], damage: 10 },
  cross: { label: "Cross", answers: ["slipLeft", "blockLeft"], damage: 13 },
  hook: { label: "Hook", answers: ["blockRight"], damage: 16 },
  uppercut: { label: "Uppercut", answers: ["slipLeft"], partial: "blockLeft", damage: 16 },
  leadUppercut: { label: "Lead uppercut", answers: ["slipRight"], partial: "blockRight", damage: 14 },
};

export const answersFor = ({ punch, target }) =>
  target === "body" ? ["elbows"] : PUNCHES[punch].answers;

// Your last defence decides what each fist throws.
export const COUNTERS = {
  slipLeft: {
    left: { label: "Left hook", type: "hook", damage: 8 },
    right: { label: "Cross", type: "cross", damage: 5 },
  },
  slipRight: {
    left: { label: "Jab", type: "jab", damage: 5 },
    right: { label: "Right uppercut", type: "uppercut", damage: 8 },
  },
  block: {
    left: { label: "Jab", type: "jab", damage: 4 },
    right: { label: "Cross", type: "cross", damage: 5 },
  },
};

export const countersFor = (defence) => COUNTERS[defence] ?? COUNTERS.block;

const head = (...punches) => punches.map((punch) => ({ punch, target: "head" }));
export const MODES = {
  basics: { label: "Jab and cross", attacks: head("jab", "cross") },
  all: {
    label: "All nine tells",
    attacks: [
      ...head(...Object.keys(PUNCHES)),
      ...["jab", "cross", "hook", "uppercut"].map((punch) => ({ punch, target: "body" })),
    ],
  },
};

export const attackKey = ({ punch, target }) => `${punch}:${target}`;

export const createFight = ({ mode = "basics", tell = 0.6, rng = Math.random } = {}) => ({
  attacks: MODES[mode].attacks,
  tell,
  rng,
  phase: "stance", // stance, circle, tell, throw, open, taunt, guard, over
  t: 0, // time in this phase
  wait: TIMING.firstWait,
  tellTime: tell,
  clock: TIMING.round,
  me: 100,
  him: 100,
  attack: null,
  recent: [],
  thrown: 0,
  verdict: null, // "hit", "half", "guarded" or the defence that beat the punch
  opening: null, // { by, left, total, max, used, last }
  dodge: null, // { hand, left } while he slips your punch
  circle: null, // { dir, time } while he moves around you
  exchanges: 0, // since he last circled
  circleAfter: CIRCLE.every[0],
  hurt: null, // { hand, left } while he reels from your counter
  slip: null, // { kind, age }
  holds: [], // blocks held down, latest last
  holdAge: 0,
  punching: null, // { hand, type, age, lands, damage }
  queued: null, // { action, age }
  freeze: 0,
  counters: 0,
  provoked: false, // this attack is his answer to your spamming
  guarded: 0, // recent punches that met a high guard
  wild: 0, // recent punches thrown before he was open
  reads: {}, // per attack: seen, beaten, times
  result: null, // "down", "points", "lost", "beaten"
  pending: [], // emitted since the last step, key presses included
  events: [],
});

const emit = (f, type, data) => f.pending.push({ type, ...data });

const setPhase = (f, phase) => {
  f.phase = phase;
  f.t = 0;
};

const backToStance = (f, min = 0) => {
  const [a, b] = TIMING.wait;
  f.wait = Math.max(min, a + f.rng() * (b - a));
  f.attack = null;
  f.opening = null;
  f.exchanges += 1;
  if (f.exchanges < f.circleAfter || f.wild > WILD.limit) return setPhase(f, "stance");
  const between = ([low, high]) => low + f.rng() * (high - low);
  f.exchanges = 0;
  f.circleAfter = Math.round(between(CIRCLE.every));
  f.circle = { dir: f.rng() < 0.5 ? -1 : 1, time: between(CIRCLE.time) };
  f.wait = CIRCLE.settle;
  setPhase(f, "circle");
};

// Jabs and crosses to the head are his bread and butter, as they are in boxing.
const STRAIGHTS = 3; // times as likely as any other punch
const isStraight = ({ punch, target }) => target === "head" && GUARD.stops.includes(punch);

// Random, but never the same punch three times running. See your high
// guard twice in quick succession and he starts going round it.
const pickAttack = (f) => {
  const [a, b] = f.recent;
  let options = f.attacks.filter((x) => !(x === a && x === b));
  if (f.guarded > 1) {
    const around = options.filter((x) => x.punch === "hook" || x.target === "body");
    if (around.length > 0 && f.rng() < GUARD.around) {
      options = around;
      emit(f, "around", {});
    }
  }
  options = options.flatMap((x) => Array(isStraight(x) ? STRAIGHTS : 1).fill(x));
  const next = options[Math.min(options.length - 1, Math.floor(f.rng() * options.length))];
  f.recent = [next, a];
  return next;
};

// What you are doing about it right now.
export const defenceOf = (f) => {
  if (f.slip) return f.slip.age < TIMING.slip ? f.slip.kind : null;
  if (f.punching) return null;
  return f.holds.at(-1) ?? null;
};

const isBeating = (f) => Boolean(f.attack) && answersFor(f.attack).includes(defenceOf(f));

const canPunch = (f) =>
  f.phase === "open" && f.opening.left > 0 && f.opening.used + (f.punching ? 1 : 0) < f.opening.max;

const opensHim = (verdict) => !["hit", "half", "guarded"].includes(verdict);

// How long you took to answer. Anything faster than a person can react was a guess.
const FASTEST_READ = 0.15;
const noteRead = (f) => {
  if (f.phase !== "tell" && f.phase !== "throw") return;
  const read = f.reads[attackKey(f.attack)];
  const time = f.t + (f.phase === "throw" ? f.tellTime : 0);
  if (read.pending === null && time >= FASTEST_READ && isBeating(f)) read.pending = time;
};

const dodge = (f, hand, wild) => {
  f.dodge = { hand, left: DODGE.time };
  emit(f, "dodged", { hand, wild });
};

const startPunch = (f, hand) => {
  if (canPunch(f)) {
    const counter = countersFor(f.opening.by)[hand];
    const dodged = f.opening.last === hand && f.rng() < DODGE.repeat;
    f.opening.last = hand;
    f.punching = { hand, type: counter.type, damage: counter.damage, label: counter.label, age: 0, lands: !dodged, dodged };
    if (dodged) {
      f.opening.used += 1;
      dodge(f, hand, false);
    }
    emit(f, "punch", { hand });
    return;
  }
  // He's still reeling but this opening is spent. No harm in one swing too many.
  if (f.phase === "open") return;
  f.wild += 1;
  if (f.phase === "stance" && !f.dodge && f.wild <= WILD.limit && f.rng() < WILD.chance) {
    const type = hand === "left" ? "jab" : "cross";
    f.punching = { hand, type, damage: WILD.damage, age: 0, lands: true, lucky: true };
    f.wait = Math.max(f.wait, f.t + TIMING.land + TIMING.hurt + 0.15); // let him finish reeling
    emit(f, "punch", { hand });
    return;
  }
  // Nothing to hit yet. He covers up, and you have dropped your guard.
  f.punching = { hand, type: hand === "left" ? "jab" : "cross", damage: 0, age: 0, lands: false };
  f.me = Math.max(1, f.me - EARLY_COST);
  emit(f, "early", { during: f.phase });
  // Circling, he is out of reach. Standing still, he slips it or covers up.
  if (f.phase === "circle" || (f.phase === "stance" && f.rng() < DODGE.wild)) {
    f.punching.dodged = true;
    if (f.phase === "stance") f.wait = Math.max(f.wait, f.t + DODGE.time + 0.1);
    dodge(f, hand, true);
  } else if (f.phase === "stance") {
    f.guardSide = hand;
    f.wait = Math.max(0.35, f.wait - f.t);
    setPhase(f, "guard");
  }
};

const act = (f, action) => {
  if (action === "left" || action === "right") {
    // Beaten his punch but he hasn't stumbled yet: hold yours for a moment.
    const almostOpen = f.phase === "throw" && (f.verdict ? opensHim(f.verdict) : isBeating(f));
    if (f.punching || almostOpen) f.queued = { action, age: 0 };
    else if (!f.slip || f.phase === "open") startPunch(f, action);
    else f.queued = { action, age: 0 };
    return;
  }
  if (f.punching || f.slip) {
    f.queued = { action, age: 0 };
    return;
  }
  f.slip = { kind: action, age: 0 };
  noteRead(f);
};

const HOLDS = ["blockLeft", "blockRight", "elbows", "highGuard"];

// action: slipLeft, slipRight, blockLeft, blockRight, elbows, highGuard, left, right
export const press = (f, action) => {
  if (f.result) return;
  if (!HOLDS.includes(action)) {
    act(f, action);
    return;
  }
  f.holds = [...f.holds.filter((h) => h !== action), action];
  f.holdAge = 0;
  noteRead(f);
};

export const release = (f, action) => {
  f.holds = f.holds.filter((h) => h !== action);
  f.holdAge = 0;
};

const finish = (f, result) => {
  f.result = result;
  f.attack = null;
  f.opening = null;
  f.punching = null;
  f.slip = null;
  f.holds = [];
  setPhase(f, "over");
  emit(f, "over", { result });
};

const stepYou = (f, dt) => {
  f.wild = Math.max(0, f.wild - dt / WILD.forget);
  f.guarded = Math.max(0, f.guarded - dt / GUARD.forget);
  if (f.slip) {
    f.slip.age += dt;
    if (f.slip.age >= TIMING.slip + TIMING.slipRecover) f.slip = null;
  }

  if (f.punching) {
    const p = f.punching;
    p.age += dt;
    if (p.lands && p.age >= TIMING.land) {
      p.lands = false;
      f.him = Math.max(0, f.him - p.damage);
      if (!p.lucky) f.counters += 1;
      f.hurt = { hand: p.hand, left: TIMING.hurt };
      f.freeze = FREEZE.land;
      if (f.opening) f.opening.used += 1;
      emit(f, "land", { hand: p.hand, label: p.label, lucky: p.lucky });
      if (f.him === 0) return finish(f, "down");
    }
    if (p.age >= TIMING.punch) f.punching = null;
  }

  if (f.holds.length > 0) {
    f.holdAge += dt;
    const drain = f.holdAge > TIMING.blockFree ? BLOCK_DRAIN : defenceOf(f) === "highGuard" ? GUARD.drain : 0;
    f.me = Math.max(1, f.me - drain * dt);
  }

  if (f.queued) {
    f.queued.age += dt;
    const { action, age } = f.queued;
    const punch = action === "left" || action === "right";
    const ready = punch ? canPunch(f) && !f.punching : !f.punching && !f.slip;
    if (ready) {
      f.queued = null;
      act(f, action);
    } else if (age > TIMING.buffer) f.queued = null;
  }
};

const contact = (f) => {
  const read = f.reads[attackKey(f.attack)];
  if (isBeating(f)) {
    f.verdict = defenceOf(f);
    read.beaten += 1;
    if (read.pending !== null) read.times.push(read.pending);
    const slipped = f.verdict.startsWith("slip");
    if (!slipped) f.freeze = FREEZE.block;
    emit(f, slipped ? "slipped" : "blocked", { attack: f.attack });
    return;
  }
  const tried = defenceOf(f);
  if (tried === "highGuard") f.guarded += 1;
  if (tried === "highGuard" && isStraight(f.attack)) {
    f.verdict = "guarded";
    f.me = Math.max(1, f.me - GUARD.cost);
    f.freeze = FREEZE.block;
    emit(f, "guarded", { attack: f.attack });
    return;
  }
  const { damage, partial } = PUNCHES[f.attack.punch];
  const half = f.attack.target === "head" && tried === partial;
  f.verdict = half ? "half" : "hit";
  f.me = Math.max(0, f.me - (half ? damage / 2 : damage));
  f.freeze = FREEZE.hurt;
  f.punching = null;
  f.queued = null;
  emit(f, "hurt", { attack: f.attack, tried, half });
  if (f.me === 0) finish(f, "beaten");
};

const stepHim = (f, dt) => {
  const before = f.t;
  f.t += dt;
  if (f.hurt) {
    f.hurt.left -= dt;
    if (f.hurt.left <= 0) f.hurt = null;
  }
  if (f.dodge) {
    f.dodge.left -= dt;
    if (f.dodge.left <= 0) f.dodge = null;
  }

  const waiting = ["stance", "guard", "circle"].includes(f.phase);
  const countering = waiting && f.wild > WILD.limit && !f.hurt && !f.dodge && !f.punching?.lands;
  if (f.clock > 0 && (countering || (f.phase === "stance" && f.t >= f.wait))) {
    f.attack = pickAttack(f);
    f.verdict = null;
    f.thrown += 1;
    // He slows down as he tires.
    f.tellTime = f.tell * (1 + 0.25 * (1 - f.him / 100));
    f.provoked = countering;
    if (countering) {
      f.tellTime = Math.max(WILD.shortest, f.tell * WILD.tell);
      f.wild = 0;
      emit(f, "countering", {});
    }
    const key = attackKey(f.attack);
    f.reads[key] ??= { ...f.attack, seen: 0, beaten: 0, times: [], pending: null };
    f.reads[key].seen += 1;
    f.reads[key].pending = null;
    setPhase(f, "tell");
  } else if (f.phase === "tell" && f.t >= f.tellTime) {
    setPhase(f, "throw");
  } else if (f.phase === "throw") {
    if (before < TIMING.contact && f.t >= TIMING.contact) contact(f);
    if (f.phase === "throw" && f.t >= TIMING.throw) {
      if (f.verdict === "hit") setPhase(f, "taunt");
      else if (!opensHim(f.verdict)) backToStance(f, f.verdict === "guarded" ? GUARD.breather : 0);
      else {
        const slipped = f.verdict.startsWith("slip") && !f.provoked;
        const total = slipped ? TIMING.openSlip : TIMING.openBlock;
        f.opening = { by: f.verdict, left: total, total, max: slipped ? CHANCES.slip : CHANCES.block, used: 0, last: null };
        setPhase(f, "open");
        emit(f, "open", {});
      }
    }
  } else if (f.phase === "open") {
    f.opening.left = Math.max(0, f.opening.left - dt);
    const spent = f.opening.left === 0 || f.opening.used >= f.opening.max;
    // A punch already on its way still gets to land.
    if (spent && !f.hurt && !f.dodge && !f.punching?.lands) backToStance(f);
  } else if (f.phase === "taunt" && f.t >= TIMING.taunt) {
    backToStance(f);
  } else if (f.phase === "circle" && f.t >= f.circle.time) {
    setPhase(f, "stance");
  } else if (f.phase === "guard" && f.t >= TIMING.guard) {
    setPhase(f, "stance");
  }
};

const tick = (f, dt) => {
  if (f.freeze > 0) {
    f.freeze = Math.max(0, f.freeze - dt);
    return;
  }
  if (f.result) {
    f.t += dt;
    return;
  }
  f.clock = Math.max(0, f.clock - dt);
  stepYou(f, dt);
  if (!f.result) stepHim(f, dt);
  // The bell never cuts an exchange short.
  if (!f.result && f.clock === 0 && ["stance", "guard", "circle"].includes(f.phase)) {
    finish(f, f.me > f.him ? "points" : "lost");
  }
};

const MAX_TICK = 1 / 120;

// Small fixed slices, so a slow frame can't skip past a window.
export const step = (f, dt) => {
  for (let left = dt; left > 1e-6; left -= MAX_TICK) tick(f, Math.min(left, MAX_TICK));
  f.events = f.pending;
  f.pending = [];
  return f.events;
};
