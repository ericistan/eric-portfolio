// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { TOUCH, createTouches, touchCancel, touchDown, touchMove, touchTick, touchUp } from "./touch.js";

const down = (s, t, over = {}) => touchDown(s, { id: 1, x: 100, y: 400, t, left: true, open: false, ...over });

test("a quick tap throws that fist and never blocks", () => {
  const s = createTouches();
  assert.deepEqual(down(s, 0), []);
  assert.deepEqual(touchTick(s, 0.06), []);
  assert.deepEqual(touchUp(s, { id: 1, t: 0.08, open: false }), [["press", "left"]]);
});

test("a finger held still blocks once it has been still long enough", () => {
  const s = createTouches();
  down(s, 0);
  assert.deepEqual(touchTick(s, TOUCH.hold - 0.01), []);
  assert.deepEqual(touchTick(s, TOUCH.hold), [["press", "blockLeft"]]);
  assert.deepEqual(touchUp(s, { id: 1, t: 0.6, open: false }), [["release", "blockLeft"]]);
});

test("a swipe slips without a block first", () => {
  const s = createTouches();
  down(s, 0);
  assert.deepEqual(touchMove(s, { id: 1, x: 90, y: 402, t: 0.03 }), []);
  assert.deepEqual(touchMove(s, { id: 1, x: 60, y: 404, t: 0.06 }), [["press", "slipLeft"]]);
  assert.deepEqual(touchTick(s, 0.3), []);
  assert.deepEqual(touchUp(s, { id: 1, t: 0.32, open: false }), []);
});

test("a finger still moving doesn't block until it settles", () => {
  const s = createTouches();
  down(s, 0);
  touchMove(s, { id: 1, x: 115, y: 400, t: 0.1 });
  assert.deepEqual(touchTick(s, 0.13), []);
  assert.deepEqual(touchTick(s, 0.1 + TOUCH.hold), [["press", "blockLeft"]]);
});

test("a swipe down holds the elbows in until the finger lifts", () => {
  const s = createTouches();
  down(s, 0);
  assert.deepEqual(touchMove(s, { id: 1, x: 104, y: 440, t: 0.05 }), [["press", "elbows"]]);
  assert.deepEqual(touchUp(s, { id: 1, t: 0.9, open: false }), [["release", "elbows"]]);
});

test("a held block swiped away lets go before it slips", () => {
  const s = createTouches();
  down(s, 0);
  touchTick(s, 0.2);
  assert.deepEqual(touchMove(s, { id: 1, x: 150, y: 400, t: 0.4 }), [["release", "blockLeft"], ["press", "slipRight"]]);
});

test("a finger landing while he's open punches straight away", () => {
  const s = createTouches();
  assert.deepEqual(down(s, 0, { left: false, open: true }), [["press", "right"]]);
  assert.deepEqual(touchUp(s, { id: 1, t: 0.05, open: true }), []);
});

test("a slow tap that brought the guard up still throws the fist, open or not", () => {
  const s = createTouches();
  down(s, 0);
  touchTick(s, TOUCH.hold);
  assert.deepEqual(touchUp(s, { id: 1, t: 0.18 }), [["release", "blockLeft"], ["press", "left"]]);
});

test("a finger held past the tap window only lets the block go", () => {
  const s = createTouches();
  down(s, 0);
  touchTick(s, TOUCH.hold);
  assert.deepEqual(touchUp(s, { id: 1, t: TOUCH.flick + 0.02 }), [["release", "blockLeft"]]);
});

test("two fingers held still are a high guard", () => {
  const s = createTouches();
  down(s, 0);
  touchDown(s, { id: 2, x: 300, y: 400, t: 0.02, left: false, open: false });
  assert.deepEqual(touchTick(s, 0.14), [["press", "blockLeft"], ["press", "blockRight"], ["press", "highGuard"]]);
  assert.deepEqual(touchUp(s, { id: 2, t: 0.5, open: false }), [["release", "blockRight"], ["release", "highGuard"]]);
});

test("a cancelled finger lets go and throws nothing", () => {
  const s = createTouches();
  down(s, 0);
  assert.deepEqual(touchCancel(s, { id: 1 }), []);
  down(s, 1);
  touchTick(s, 1.2);
  assert.deepEqual(touchCancel(s, { id: 1 }), [["release", "blockLeft"]]);
});
