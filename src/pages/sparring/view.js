import { TIMING } from "./rules.js";
import POSES, { blendPose } from "./poses.js";

// Turns the fight's state into what is on screen this frame: his pose, where
// your gloves are and how far your head has moved. Rive takes over the pose.

const TELLS = {
  head: { jab: "jabHead", cross: "crossHead", hook: "hookHead", uppercut: "uppercutHead", leadUppercut: "leadUppercutHead" },
  body: { jab: "jabBody", cross: "crossBody", hook: "hookBody", uppercut: "uppercutBody" },
};
const THROWS = {
  head: { jab: "jab", cross: "punch", hook: "hook", uppercut: "uppercut", leadUppercut: "leadUppercut" },
  body: { jab: "jabLow", cross: "punchBody", hook: "hookLow", uppercut: "uppercutLow" },
};
const LEAD = ["jab", "hook", "leadUppercut"]; // thrown from his front hand, on your right

// Seconds to move into a pose. A tell is spread out so his hips visibly turn.
const poseFor = (f) => {
  if (f.result === "down") return ["down", 0.28];
  if (f.result) return [f.result === "points" ? "tired" : "taunt", 0.3];
  if (f.hurt) return [f.hurt.hand === "left" ? "hit" : "hitRight", 0.06];
  if (f.dodge) return [f.dodge.hand === "left" ? "dodgeRight" : "dodgeLeft", 0.08];
  if (f.phase === "tell") return [TELLS[f.attack.target][f.attack.punch], Math.min(0.3, f.tellTime * 0.5)];
  if (f.phase === "throw") return [THROWS[f.attack.target][f.attack.punch], 0.11];
  if (f.phase === "open") return [LEAD.includes(f.attack.punch) ? "openRight" : "open", 0.16];
  if (f.phase === "taunt") return ["taunt", 0.2];
  if (f.phase === "guard") return [f.guardSide === "left" ? "blockLeft" : "blockRight", 0.08];
  // Catching his breath, but always back on guard before the next tell.
  if (f.him < 30 && f.wait - f.t > 0.4) return ["tired", 0.3];
  return ["stance", 0.22];
};

// Where the fighter's 400 x 560 box sits in the 1440 x 900 ring.
export const FIGHTER = { x: 492, y: 128, scale: 640 / 560 };
export const PIVOT = [720, 900];
export const FEET = [720, 720];
// The floor point he stands on: the middle of the shadow Boxer draws at (204, 522).
export const STANDS = [FIGHTER.x + 204 * FIGHTER.scale, FIGHTER.y + 522 * FIGHTER.scale];
const LEAN = { x: 130, rot: 9 };
// Ring units the picture rises when you duck: your eyes drop about a head.
const DUCK = { wide: 84, small: 46 };

// Your hook, as [sideways from his head, drop, turn, size, speed] for each part of the swing.
const HOOK = { wide: 0.025, until: 0.21, out: [360, 60, 30, 0.84, 60], hit: [84, 6, 78, 0.68, 60], through: [-150, 48, 104, 0.74, 20] };

const easeOut = (t) => 1 - (1 - t) ** 3;
// Eases toward a target, then lands on it, so a settled scene stops changing.
const chase = (from, to, dt, rate) => {
  const next = from + (to - from) * (1 - Math.exp(-dt * rate));
  return Math.abs(to - next) < 1e-3 ? to : next;
};

export const createView = (key = "stance") => ({
  key,
  from: POSES[key],
  pose: POSES[key],
  age: 1,
  time: 0,
  camera: { x: 0, y: 0, rot: 0 }, // y: how far the picture rises as you duck
  zoom: 1,
  shake: 0,
  at: 0, // how far he has drifted from the middle of your view
  pan: 0, // how far round the ring you have turned to follow him
  stride: 0, // 0 standing, 1 on the move
  stop: 0, // hit-stop left
  light: { tell: 0, open: 0 }, // 0 to 1: the light closing in, the gold sweep
  flash: 0, // clock for the camera flashes in the crowd
  wash: 0, // red at the edges of your view after a hit
  ghost: 0, // double vision after a hit
  rush: 0, // speed lines while you slip
  wobble: 0, // the ropes shivering after anyone is hit
  left: null,
  right: null,
});

const bounce = (pose, time) => {
  const y = Math.sin(time * 7) * 4;
  const up = (a, k = 1) => [a[0], a[1] + y * k, ...a.slice(2)];
  return {
    ...pose,
    head: up(pose.head), neck: up(pose.neck), hip: up(pose.hip, 0.6),
    gl: up(pose.gl, 1.3), gr: up(pose.gr, 1.3), el: up(pose.el), er: up(pose.er),
  };
};

// Quick sideways steps: one foot reaches, the other closes the gap.
const shuffle = (pose, time, amount) => {
  const reach = Math.sin(time * 13) * 15 * amount;
  const lift = Math.cos(time * 13) * 14 * amount;
  const hop = -Math.abs(Math.sin(time * 13)) * 7 * amount;
  const move = (a, x, y) => [a[0] + x, a[1] + y, ...a.slice(2)];
  const next = { ...pose };
  for (const k of ["head", "neck", "hip", "gl", "gr", "el", "er"]) next[k] = move(pose[k], 0, hop);
  next.fl = move(pose.fl, -reach, -Math.max(0, lift));
  next.fr = move(pose.fr, reach, -Math.max(0, -lift));
  next.kl = move(pose.kl, -reach * 0.5, hop - Math.max(0, lift) * 0.6);
  next.kr = move(pose.kr, reach * 0.5, hop - Math.max(0, -lift) * 0.6);
  return next;
};

// The lamp rig and the scoreboard hanging from it. On a phone the rig drops
// below the tape strips, so the board sits between them.
export const BOARD = { drop: 16, h: 88 };
const rigTop = (half) => 450 - half.h + (half.w < 400 ? 96 : 6);
// Share of your duck the rig hangs lower by, so it rises less than he does and the clock stays on screen.
const RIG_HOLD = 0.75;

// half: how much of the 1440 x 900 ring the screen shows, from its centre.
// Step back far enough that the dots over his head clear the scoreboard and,
// on a phone, his front foot clears your gloves.
const zoomFor = (half) =>
  Math.min(half.w < 400 ? 0.82 : 1, (FEET[1] - rigTop(half) - BOARD.drop - BOARD.h - 75) / 534);

// Hit-stop, in seconds. Only the picture holds; the fight runs on underneath.
const STOP = { clean: 0.08, block: 0.04 };
const stopFor = (e) =>
  (e.type === "land" || (e.type === "hurt" && !e.half) ? STOP.clean : e.type === "blocked" || e.type === "guarded" ? STOP.block : 0);

// Lean as far as the screen allows while keeping his head and the ring on it.
const leanFor = (half, zoom) => {
  const perDegree = 10.4;
  const room = half.w - 180 * zoom;
  const full = LEAN.x + LEAN.rot * perDegree;
  const share = Math.min(1, room / full);
  const rot = Math.max(4, LEAN.rot * share);
  return { rot, x: Math.min(LEAN.x, room - rot * perDegree) };
};

const gloveTarget = (side, f, half, small, hit) => {
  const m = side === "left" ? -1 : 1;
  const bottom = 450 + half.h;
  const size = small ? 0.5 : 0.92;
  const at = (x, y, rot, scale, rate) => ({ x: 720 + m * x, y, rot: -m * rot, scale: scale * size, rate });

  // A hook swings out wide, comes round onto the side of his head and carries on across.
  if (f.punching?.hand === side && f.punching.type === "hook" && f.punching.age < HOOK.until) {
    const age = f.punching.age;
    const [reach, drop, rot, scale, rate] = age < HOOK.wide ? HOOK.out : age < TIMING.land ? HOOK.hit : HOOK.through;
    return { x: hit[0] + m * reach, y: hit[1] + drop, rot: -m * rot, scale: (small ? 0.7 : 1) * scale, rate };
  }
  if (f.punching?.hand === side && f.punching.age < 0.13) {
    const [reach, drop, rot] = { jab: [64, 24, 14], cross: [64, 24, 24], hook: [96, 10, 66], uppercut: [34, 92, 4] }[f.punching.type];
    return { x: hit[0] + m * reach, y: hit[1] + drop, rot: -m * rot, scale: small ? 0.46 : 0.66, rate: 42 };
  }
  const held = f.punching ? null : f.holds.at(-1);
  // Ducked behind your guard: gloves up by your cheeks, elbows tucked under them.
  if (held === "elbows") return at(small ? 100 : 205, bottom - (small ? 250 : 320), 3, 1.12, 26);
  // Wide enough apart that you can still read his hips between them.
  if (held === "highGuard") return at(small ? 135 : 310, bottom - (small ? 330 : 430), 8, 1.12, 26);
  if (held === (side === "left" ? "blockLeft" : "blockRight")) {
    return at(small ? 120 : 240, bottom - (small ? 300 : 380), 2, 1.2, 26);
  }
  return at(Math.min(555, half.w - (small ? 40 : 60)), bottom - (small ? 120 : 130), small ? 4 : 8, 1, 14);
};

// intro: the round hasn't started, so he plays to the crowd.
export const updateView = (v, f, dt, { half, reduced, intro = false }) => {
  const small = half.w < 400;
  if (!reduced) for (const e of f.events) v.stop = Math.max(v.stop, stopFor(e));
  const still = v.stop > 0 ? 0 : dt;
  v.stop = Math.max(0, v.stop - dt);
  v.time += still;

  const [key, duration] = intro ? ["taunt", 0.3] : poseFor(f);
  if (key !== v.key) {
    v.from = v.pose;
    v.key = key;
    v.age = 0;
  }
  v.age += still;
  v.pose = blendPose(v.from, POSES[key], easeOut(Math.min(1, v.age / duration)));
  v.drawn = key === "stance" && !reduced ? bounce(v.pose, v.time) : v.pose;

  // He leads and you turn with him, so the ring slides past while he stays near the middle.
  const circling = f.phase === "circle";
  const push = circling && !reduced ? Math.sin(Math.PI * Math.min(1, f.t / f.circle.time)) ** 0.6 : 0;
  v.stride = chase(v.stride, push, still, 14);
  if (v.stride > 0.01) v.drawn = shuffle(v.drawn, v.time, v.stride);
  if (push > 0) v.pan += f.circle.dir * push * 620 * still;
  const idle = f.phase === "stance" && !f.hurt && !reduced ? Math.sin(v.time * 2.1) * 14 : 0;
  v.at = chase(v.at, push > 0 ? f.circle.dir * push * (small ? 34 : 130) : idle, still, push > 0 ? 7 : 10);

  // The body-shot arrow: up for the whole tell, gone once the punch arrives.
  const low = f.attack?.target === "body" && (f.phase === "tell" || (f.phase === "throw" && f.t < TIMING.contact));
  v.low = !low ? 0 : reduced || f.phase === "throw" ? 1 : easeOut(Math.min(1, f.t / 0.14));

  // You stay leaned over while he is open, because that is what loads your punch.
  const lean = f.slip?.age < 0.5 ? f.slip.kind : f.phase === "open" ? f.opening.by : null;
  const side = lean === "slipLeft" ? 1 : lean === "slipRight" ? -1 : 0;
  v.zoom = zoomFor(half);
  const most = leanFor(half, v.zoom);
  v.camera.x = chase(v.camera.x, side * (reduced ? Math.max(30, most.x) : most.x), dt, 18);
  v.camera.rot = chase(v.camera.rot, reduced ? 0 : side * most.rot, dt, 18);
  // Elbows down is a duck: your eyes drop, so he and the hall rise in your view.
  const ducking = !f.result && !f.punching && f.holds.at(-1) === "elbows";
  v.camera.y = chase(v.camera.y, ducking ? -(small ? DUCK.small : DUCK.wide) : 0, dt, ducking ? 16 : 11);
  v.rig = FEET[1] + (rigTop(half) - FEET[1] - RIG_HOLD * v.camera.y) / v.zoom;

  // The lamp closes in on a tell and swings gold onto him while he's open.
  const telling = f.phase === "tell" || f.phase === "throw";
  v.light.tell = chase(v.light.tell, telling ? 1 : 0, still, telling ? 9 : 5);
  v.light.open = chase(v.light.open, f.phase === "open" ? 1 : 0, still, f.phase === "open" ? 12 : 4);
  v.flash += still * (1 + 3 * v.light.open);

  const hurt = f.events.find((e) => e.type === "hurt");
  if (hurt) {
    v.shake = Math.max(v.shake, hurt.half ? 0.4 : 1);
    v.wash = Math.max(v.wash, hurt.half ? 0.5 : 1);
    if (!reduced) v.ghost = Math.max(v.ghost, hurt.half ? 0.5 : 1);
  }
  v.wash = Math.max(0, v.wash - dt * 2.2);
  v.ghost = Math.max(0, v.ghost - dt * 4);
  v.rush = !reduced && f.slip ? Math.max(0, 1 - f.slip.age / 0.3) : 0;
  if (!reduced && f.events.some((e) => e.type === "hurt" || e.type === "land")) v.wobble = 1;
  v.wobble = Math.max(0, v.wobble - still * 2.5);
  if (f.events.some((e) => e.type === "guarded")) v.shake = Math.max(v.shake, 0.2);
  v.shake = reduced ? 0 : Math.max(0, v.shake - dt * 4);
  v.offset = [Math.sin(v.time * 90) * v.shake * 16, Math.cos(v.time * 70) * v.shake * 12];

  // His head, as it appears after your own head has moved. A punch he slips goes where it was.
  const aim = f.punching?.dodged ? POSES.stance.head : v.drawn.head;
  const hit = apply(worldMatrix({ camera: v.camera, zoom: v.zoom, offset: [0, 0] }), [
    FIGHTER.x + v.at + aim[0] * FIGHTER.scale,
    FIGHTER.y + aim[1] * FIGHTER.scale,
  ]);
  for (const k of ["left", "right"]) {
    const to = gloveTarget(k, f, half, small, hit);
    const now = v[k] ?? to;
    const next = {};
    for (const n of ["x", "y", "rot", "scale"]) next[n] = chase(now[n], to[n], still, to.rate);
    v[k] = next;
  }
  return v;
};

// Where a verdict stamp lands, in ring units: beside him on a wide screen,
// on the side your lean has pushed him away from; on a phone, between the
// scoreboard and his head.
export const stampSpot = (half, zoom, side) =>
  half.w < 400
    ? [720, (rigTop(half) + (BOARD.drop + BOARD.h) * zoom + FEET[1] - 534 * zoom) / 2]
    : [720 + side * Math.min(470, half.w - 170), 300];

// 2D affines in SVG matrix order [a, b, c, d, e, f]: x' = ax + cy + e, y' = bx + dy + f.
export const compose = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
export const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export const translate = (x, y) => [1, 0, 0, 1, x, y];
export const scaleAbout = (k, [x, y]) => [k, 0, 0, k, x * (1 - k), y * (1 - k)];
const rotateAbout = (deg, [x, y]) => {
  const a = (deg * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  return [cos, sin, -sin, cos, x - x * cos + y * sin, y - x * sin - y * cos];
};

// Your head: the lean, the roll and the shake, applied to everything in the ring.
// The hall's camera (hallLens.js) uses this too, so the fighter and the floor move as one.
export const headMatrix = ({ camera, offset }) =>
  compose(translate(camera.x + offset[0], (camera.y ?? 0) + offset[1]), rotateAbout(camera.rot, PIVOT));
export const worldMatrix = (v) => compose(headMatrix(v), scaleAbout(v.zoom, FEET));
export const worldTransform = (v) => `matrix(${worldMatrix(v).join(" ")})`;
