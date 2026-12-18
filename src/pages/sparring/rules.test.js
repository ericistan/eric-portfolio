// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { PUNCHES, TIMING, answersFor, createFight, press, release, step } from "./rules.js";

const FRAME = 1 / 60;

// A fight that only ever throws the given attack.
const only = (punch, target = "head", opts) => {
  const f = createFight({ mode: "all", rng: () => 0, ...opts });
  f.attacks = [{ punch, target }];
  f.recent = [];
  // One attack would be filtered out as a repeat, so keep history empty.
  Object.defineProperty(f, "recent", { get: () => [], set: () => {} });
  return f;
};

const until = (f, done, limit = 20) => {
  const seen = [];
  for (let t = 0; t < limit; t += FRAME) {
    seen.push(...step(f, FRAME));
    if (done(f, seen)) return seen;
  }
  throw new Error(`never happened, stuck in ${f.phase}`);
};
const run = (f, seconds) => {
  const seen = [];
  for (let t = 0; t < seconds; t += FRAME) seen.push(...step(f, FRAME));
  return seen;
};
const inTell = (f, at = 0.3) => until(f, () => f.phase === "tell" && f.t >= at);
const has = (events, type) => events.some((e) => e.type === type);

const DEFENCES = ["slipLeft", "slipRight", "blockLeft", "blockRight", "elbows"];
for (const punch of Object.keys(PUNCHES)) {
  for (const target of ["head", "body"]) {
    for (const defence of DEFENCES) {
      const beats = answersFor({ punch, target }).includes(defence);
      test(`${defence} ${beats ? "beats" : "loses to"} a ${punch} to the ${target}`, () => {
        const f = only(punch, target);
        inTell(f);
        press(f, defence);
        const seen = until(f, (_, e) => has(e, "hurt") || has(e, "open"));
        assert.equal(has(seen, "open"), beats);
        assert.equal(f.me < 100, !beats);
      });
    }
  }
}

test("doing nothing gets you hit", () => {
  const f = only("cross");
  until(f, (_, e) => has(e, "hurt"));
  assert.equal(f.me, 100 - PUNCHES.cross.damage);
});

for (const [punch, block, wrong] of [["uppercut", "blockLeft", "blockRight"], ["leadUppercut", "blockRight", "blockLeft"]]) {
  test(`blocking a ${punch} on the right side halves it, with no opening`, () => {
    const play = (defence, target) => {
      const f = only(punch, target);
      inTell(f);
      press(f, defence);
      const seen = until(f, () => f.phase === "stance" || f.phase === "taunt" || f.phase === "open");
      return { lost: 100 - f.me, phase: f.phase, open: has(seen, "open") };
    };
    const full = PUNCHES[punch].damage;
    assert.deepEqual(play(block, "head"), { lost: full / 2, phase: "stance", open: false });
    assert.equal(play(wrong, "head").lost, full);
    assert.equal(play(block, "body").lost, full);
  });
}

test("slipping the instant he twitches is too early", () => {
  const f = only("cross");
  inTell(f, 0);
  press(f, "slipLeft");
  assert.ok(has(until(f, (_, e) => has(e, "hurt") || has(e, "open")), "hurt"));
});

test("slip left sets up the left hook, and a slip allows three punches", () => {
  const f = only("cross");
  inTell(f);
  press(f, "slipLeft");
  until(f, () => f.phase === "open");
  press(f, "left");
  const first = until(f, (_, e) => has(e, "land"));
  assert.equal(first.find((e) => e.type === "land").label, "Left hook");
  for (const hand of ["right", "left"]) {
    run(f, 0.25);
    press(f, hand);
    until(f, (_, e) => has(e, "land"), 0.4);
  }
  assert.equal(f.counters, 3);
  const energy = f.me;
  run(f, 0.1);
  press(f, "right");
  run(f, 0.05);
  assert.equal(f.counters, 3);
  assert.equal(f.me, energy);
});

test("he slips the same fist twice running, but never a switch", () => {
  const combo = (...hands) => {
    const f = only("cross");
    inTell(f);
    press(f, "slipLeft");
    until(f, () => f.phase === "open");
    const seen = [];
    for (const hand of hands) {
      press(f, hand);
      seen.push(...run(f, 0.3));
    }
    return { landed: f.counters, dodged: seen.filter((e) => e.type === "dodged").length };
  };
  assert.deepEqual(combo("left", "left", "right"), { landed: 2, dodged: 1 });
  assert.deepEqual(combo("left", "right", "left"), { landed: 3, dodged: 0 });
});

test("he circles every few exchanges, never attacks while he does, and then fights on", () => {
  const f = createFight();
  let circled = 0;
  let last = "";
  for (let t = 0; t < 28 && !f.result; t += FRAME) {
    step(f, FRAME);
    f.me = 100;
    if (f.phase === "circle" && last !== "circle") circled += 1;
    if (last === "circle" && f.phase !== "circle") assert.equal(f.phase, "stance");
    last = f.phase;
  }
  assert.ok(circled >= 2 && circled <= 6, `${circled}`);
});

test("a block allows one punch", () => {
  const f = only("jab");
  inTell(f);
  press(f, "blockRight");
  until(f, () => f.phase === "open");
  release(f, "blockRight");
  press(f, "right");
  run(f, 0.15);
  press(f, "left");
  run(f, 0.3);
  assert.equal(f.counters, 1);
});

test("a punch pressed just before he stumbles still lands", () => {
  const f = only("cross");
  inTell(f);
  press(f, "slipLeft");
  until(f, () => f.phase === "throw" && f.verdict);
  press(f, "left");
  until(f, (_, e) => has(e, "land"), 0.5);
  assert.equal(f.me, 100);
});

test("punching early usually costs energy and does not land", () => {
  const f = only("cross", "head", { rng: () => 0.9 });
  run(f, 0.5);
  press(f, "left");
  assert.equal(f.phase, "guard");
  assert.ok(has(step(f, FRAME), "early"));
  assert.ok(f.me < 100);
  run(f, 0.3);
  assert.equal(f.him, 100);
});

test("a high guard catches jabs and crosses for a little energy and no opening", () => {
  for (const punch of ["jab", "cross"]) {
    const f = only(punch);
    inTell(f, 0.5);
    press(f, "highGuard");
    const seen = until(f, () => f.phase === "stance");
    assert.ok(has(seen, "guarded") && !has(seen, "hurt") && !has(seen, "open"));
    assert.ok(f.me > 94 && f.me < 98, `${f.me}`);
  }
});

test("hooks, uppercuts and body shots get past a high guard at full damage", () => {
  const past = [["hook", "head"], ["uppercut", "head"], ["leadUppercut", "head"], ["jab", "body"], ["cross", "body"]];
  for (const [punch, target] of past) {
    const f = only(punch, target);
    inTell(f, 0.5);
    press(f, "highGuard");
    until(f, (_, e) => has(e, "hurt"));
    assert.ok(f.me <= 100 - PUNCHES[punch].damage);
  }
});

const afterGuarding = (times, mode) => {
  let around = 0;
  for (let i = 0; i < 400; i++) {
    const f = createFight({ mode });
    f.guarded = times;
    until(f, () => f.phase === "tell");
    if (f.attack.punch === "hook" || f.attack.target === "body") around += 1;
  }
  return around / 400;
};

test("he goes around a high guard once you lean on it, but not after one", () => {
  assert.ok(afterGuarding(2, "all") > 0.75);
  assert.ok(afterGuarding(1, "all") < 0.7);
  assert.equal(afterGuarding(2, "basics"), 0);
});

test("two guarded punches in a row are enough for him to notice", () => {
  const f = only("cross");
  for (let i = 0; i < 2; i++) {
    inTell(f, 0.4);
    press(f, "highGuard");
    until(f, () => f.phase === "stance");
    release(f, "highGuard");
  }
  until(f, () => f.phase === "tell");
  assert.ok(f.guarded > 1);
});

test("now and then an early punch sneaks through, for little", () => {
  const f = only("cross", "head", { rng: () => 0.1 });
  run(f, 0.3);
  press(f, "left");
  assert.ok(has(run(f, 0.15), "land"));
  assert.equal(f.him, 97);
  assert.equal(f.me, 100);
  assert.equal(f.counters, 0);
});

test("spamming punches brings a counter with a much shorter tell, which can still be beaten", () => {
  const f = only("cross", "head", { rng: () => 0.9 });
  for (let i = 0; i < 3; i++) {
    press(f, "left");
    run(f, 0.27);
    if (f.phase === "tell") break;
  }
  assert.equal(f.phase, "tell");
  assert.ok(f.tellTime < f.tell * 0.6);
  press(f, "slipLeft");
  assert.ok(has(until(f, (_, e) => has(e, "hurt") || has(e, "open")), "open"));
  assert.equal(f.opening.max, 1);
});

test("a couple of early punches, spaced out, do not bring the counter", () => {
  const f = only("cross", "head", { rng: () => 0.9 });
  const seen = [];
  for (let i = 0; i < 2; i++) {
    press(f, "left");
    seen.push(...run(f, 0.5));
  }
  seen.push(...until(f, () => f.phase === "tell"));
  assert.ok(!has(seen, "countering"));
  assert.ok(f.tellTime >= f.tell);
});

test("holding a block for too long drains you, and a fresh one does not", () => {
  const f = only("cross");
  press(f, "blockRight");
  run(f, 0.9);
  assert.equal(f.me, 100);
  run(f, 0.4);
  assert.ok(f.me < 100);
});

test("a perfect round knocks him down", () => {
  const f = createFight();
  until(f, () => {
    if (f.phase === "tell" && f.t > f.tellTime - 0.2 && !f.slip) press(f, answersFor(f.attack)[0]);
    if (f.phase === "open" && !f.punching) press(f, f.opening.last === "left" ? "right" : "left");
    return f.result;
  }, 60);
  assert.equal(f.result, "down");
  assert.equal(f.me, 100);
});

test("a round of doing nothing is lost", () => {
  const f = createFight();
  until(f, () => f.result, 60);
  assert.ok(["beaten", "lost"].includes(f.result));
});

test("ahead at the bell wins on points", () => {
  const f = only("jab");
  f.him = 60;
  f.clock = 0.2;
  until(f, () => f.result);
  assert.equal(f.result, "points");
});

test("frame rate does not change the outcome", () => {
  const play = (frame) => {
    const f = only("cross");
    let pressed = false;
    for (let t = 0; t < TIMING.round + 10 && !f.result; t += frame) {
      step(f, frame);
      if (f.phase === "tell" && f.t > 0.35 && !pressed) press(f, "slipLeft");
      pressed = f.phase === "tell" && f.t > 0.35;
    }
    return f.me;
  };
  assert.equal(play(1 / 30), play(1 / 144));
});

// A clean hit freezes the picture for a moment, but never the fight or its clock.
test("the clock keeps running through a hit either way", () => {
  const runsOn = (f) => {
    const before = f.clock;
    step(f, 0.1);
    assert.ok(Math.abs(before - f.clock - 0.1) < 1e-9);
  };
  const f = only("cross");
  until(f, (_, e) => has(e, "hurt"));
  runsOn(f);
  until(f, () => f.phase === "stance");
  inTell(f);
  press(f, "slipLeft");
  until(f, () => f.phase === "open");
  press(f, "left");
  until(f, (_, e) => has(e, "land"));
  runsOn(f);
});

test("the round keeps a tally for the corner: hits per punch, slipped repeats, punches on the high guard", () => {
  const f = only("cross");
  until(f, (_, e) => has(e, "hurt"));
  inTell(f);
  press(f, "highGuard");
  until(f, () => f.phase === "stance");
  release(f, "highGuard");
  inTell(f);
  press(f, "slipLeft");
  until(f, () => f.phase === "open");
  press(f, "left");
  run(f, 0.3);
  press(f, "left");
  run(f, 0.3);
  const read = f.reads["cross:head"];
  assert.deepEqual([read.seen, read.beaten, read.hits], [3, 1, 1]);
  assert.equal(f.leaned, 1);
  assert.equal(f.repeats, 1);
  assert.equal(f.mode, "all");
});
