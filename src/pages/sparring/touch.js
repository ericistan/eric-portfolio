// Touch gestures as plain state, with no React and no DOM, so they can be
// tested: fingers in, the fight's actions out. Each half of the screen is that
// hand. A finger held still blocks (both halves held is a high guard), a swipe
// slips or tucks the elbows in, and a quick tap throws that fist (too early
// unless he's open, as J and K are).
//
// A finger only becomes a block once it has been still for TOUCH.hold. His
// fastest tell is 0.28 s and his glove lands 0.14 s after it, so a block has
// to be down 0.42 s after the tell starts; a person needs about 0.25 s to see
// it and touch, which leaves room for 0.12 s of waiting. A real tap on glass
// often lasts longer than that, so the guard may come up for a moment; if the
// finger is gone again within TOUCH.flick it was a tap all the same, and the
// fist is thrown. Only a finger that stays down is a block.
export const TOUCH = {
  hold: 0.12, // seconds still before a finger blocks
  still: 12, // px a finger may wander and still count as still
  swipe: 28, // px to a swipe
  tap: 0.3, // seconds: a finger that never settled and lifts within this is a tap
  flick: 0.25, // seconds: a finger down and up within this was a tap, even if the guard came up
};

export const createTouches = () => ({ fingers: new Map(), high: false });

const fist = (left) => (left ? "left" : "right");

// Both blocks held is a high guard.
const syncHigh = (s, out) => {
  const holds = [...s.fingers.values()].map((f) => f.hold);
  const both = holds.includes("blockLeft") && holds.includes("blockRight");
  if (both !== s.high) out.push([both ? "press" : "release", "highGuard"]);
  s.high = both;
  return out;
};

// open: he's open right now, so a finger landing punches straight away.
export const touchDown = (s, { id, x, y, t, left, open }) => {
  if (open) return [["press", fist(left)]];
  s.fingers.set(id, { x, y, rest: [x, y], restAt: t, at: t, left, kind: "pending", hold: null });
  return [];
};

export const touchMove = (s, { id, x, y, t }) => {
  const f = s.fingers.get(id);
  if (!f || f.kind === "swipe") return [];
  const [dx, dy] = [x - f.x, y - f.y];
  if (Math.max(Math.abs(dx), dy) < TOUCH.swipe) {
    // Still moving: it has to settle again before it blocks.
    if (f.kind === "pending" && Math.hypot(x - f.rest[0], y - f.rest[1]) > TOUCH.still) {
      f.rest = [x, y];
      f.restAt = t;
    }
    return [];
  }
  const out = [];
  if (f.hold) out.push(["release", f.hold]);
  f.kind = "swipe";
  f.hold = null;
  if (dy > Math.abs(dx)) {
    f.hold = "elbows";
    out.push(["press", "elbows"]);
  } else out.push(["press", dx < 0 ? "slipLeft" : "slipRight"]);
  return syncHigh(s, out);
};

// Fingers that have been still long enough become blocks.
export const touchTick = (s, t) => {
  const out = [];
  for (const f of s.fingers.values()) {
    if (f.kind !== "pending" || t - f.restAt < TOUCH.hold - 1e-9) continue;
    f.kind = "block";
    f.hold = f.left ? "blockLeft" : "blockRight";
    out.push(["press", f.hold]);
  }
  return out.length ? syncHigh(s, out) : out;
};

export const touchUp = (s, { id, t }) => {
  const f = s.fingers.get(id);
  if (!f) return [];
  s.fingers.delete(id);
  const out = [];
  if (f.hold) out.push(["release", f.hold]);
  const tap = f.kind === "pending" && t - f.at <= TOUCH.tap;
  const flick = f.kind === "block" && t - f.at <= TOUCH.flick;
  if (tap || flick) out.push(["press", fist(f.left)]);
  return syncHigh(s, out);
};

// The finger left the screen without a lift (the browser took it): let go, throw nothing.
export const touchCancel = (s, { id }) => {
  const f = s.fingers.get(id);
  if (!f) return [];
  s.fingers.delete(id);
  return syncHigh(s, f.hold ? [["release", f.hold]] : []);
};
