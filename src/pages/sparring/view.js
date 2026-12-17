import { TIMING } from "./rules";
import POSES, { blendPose } from "./poses";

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
const PIVOT = [720, 900];
const FEET = [720, 720];
const LEAN = { x: 130, rot: 9 };

const easeOut = (t) => 1 - (1 - t) ** 3;
const chase = (from, to, dt, rate) => from + (to - from) * (1 - Math.exp(-dt * rate));

export const createView = () => ({
  key: "stance",
  from: POSES.stance,
  pose: POSES.stance,
  age: 1,
  time: 0,
  camera: { x: 0, rot: 0 },
  zoom: 1,
  shake: 0,
  at: 0, // how far he has drifted from the middle of your view
  pan: 0, // how far round the ring you have turned to follow him
  stride: 0, // 0 standing, 1 on the move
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

// half: how much of the 1440 x 900 ring the screen shows, from its centre.
// Step back far enough that his head clears the clock and, on a phone, his
// front foot clears your gloves.
const zoomFor = (half) =>
  Math.min(half.w < 400 ? 0.82 : 1, (FEET[1] - (450 - half.h) - half.hud) / 534);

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

  if (f.punching?.hand === side && f.punching.age < 0.13) {
    const [reach, drop, rot] = { jab: [64, 24, 14], cross: [64, 24, 24], hook: [96, 10, 66], uppercut: [34, 92, 4] }[f.punching.type];
    return { x: hit[0] + m * reach, y: hit[1] + drop, rot: -m * rot, scale: small ? 0.46 : 0.66, rate: 42 };
  }
  const held = f.punching ? null : f.holds.at(-1);
  if (held === "elbows") return at(small ? 75 : 130, bottom - (small ? 190 : 210), -4, 1.05, 26);
  // Wide enough apart that you can still read his hips between them.
  if (held === "highGuard") return at(small ? 135 : 310, bottom - (small ? 330 : 430), 8, 1.12, 26);
  if (held === (side === "left" ? "blockLeft" : "blockRight")) {
    return at(small ? 120 : 240, bottom - (small ? 300 : 380), 2, 1.2, 26);
  }
  return at(Math.min(555, half.w - (small ? 40 : 60)), bottom - (small ? 120 : 130), small ? 4 : 8, 1, 14);
};

export const updateView = (v, f, dt, { half, reduced }) => {
  const small = half.w < 400;
  const still = f.freeze > 0 ? 0 : dt;
  v.time += still;

  const [key, duration] = poseFor(f);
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

  if (f.events.some((e) => e.type === "hurt")) v.shake = Math.max(v.shake, f.events.some((e) => e.half) ? 0.4 : 1);
  if (f.events.some((e) => e.type === "guarded")) v.shake = Math.max(v.shake, 0.2);
  v.shake = reduced ? 0 : Math.max(0, v.shake - dt * 4);
  v.offset = [Math.sin(v.time * 90) * v.shake * 16, Math.cos(v.time * 70) * v.shake * 12];

  // His head, as it appears after your own head has moved. A punch he slips goes where it was.
  const aim = f.punching?.dodged ? POSES.stance.head : v.drawn.head;
  const head = [
    FEET[0] + (FIGHTER.x + v.at + aim[0] * FIGHTER.scale - FEET[0]) * v.zoom - PIVOT[0],
    FEET[1] + (FIGHTER.y + aim[1] * FIGHTER.scale - FEET[1]) * v.zoom - PIVOT[1],
  ];
  const a = (v.camera.rot * Math.PI) / 180;
  const hit = [
    PIVOT[0] + v.camera.x + head[0] * Math.cos(a) - head[1] * Math.sin(a),
    PIVOT[1] + head[0] * Math.sin(a) + head[1] * Math.cos(a),
  ];
  for (const k of ["left", "right"]) {
    const to = gloveTarget(k, f, half, small, hit);
    const now = v[k] ?? to;
    const next = {};
    for (const n of ["x", "y", "rot", "scale"]) next[n] = chase(now[n], to[n], still, to.rate);
    v[k] = next;
  }
  return v;
};

export const worldTransform = (v) =>
  `translate(${v.camera.x + v.offset[0]} ${v.offset[1]}) rotate(${v.camera.rot} ${PIVOT.join(" ")}) translate(${FEET.map((n) => n * (1 - v.zoom)).join(" ")}) scale(${v.zoom})`;
