// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { createFight } from "./rules.js";
import { FEET, STANDS, apply, createView, updateView, worldMatrix } from "./view.js";
import { LENS, cameraFor, footOf, lensFor, pinhole } from "./hallLens.js";

const heads = [];
for (const x of [-130, -40, 0, 75, 130])
  for (const rot of [-9, 0, 4, 9])
    for (const zoom of [0.82, 0.918, 1])
      for (const pan of [0, 300, -1700, 5000])
        for (const at of [-130, 0, 14])
          for (const y of [0, -84]) heads.push({ camera: { x, y, rot }, zoom, pan, at, offset: [x / 20, -rot] });

const near = (a, b, within) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < within, `${a} vs ${b}`);
const SCREENS = [{ w: 720, h: 450 }, { w: 207.9, h: 450 }, { w: 853.3, h: 450 }];

test("the floor under him lands on his drawn feet for every lean, roll, zoom, turn and drift", () => {
  for (const v of heads) {
    const { head, ring } = lensFor(v);
    near(apply(ring, pinhole(head, footOf(head, v.at))), apply(worldMatrix(v), [STANDS[0] + v.at, STANDS[1]]), 1e-6);
  }
});

test("the hall's camera puts the floor under his feet on them too, on any screen", () => {
  for (const half of SCREENS)
    for (const v of heads) {
      const { head } = lensFor(v);
      near(cameraFor(v, half).project(footOf(head, v.at)), apply(worldMatrix(v), [STANDS[0] + v.at, STANDS[1]]), 1e-6);
    }
});

test("a man his height would be drawn his size, so the floor and the fighter share a scale", () => {
  for (const v of heads) {
    const { head, ring } = lensFor(v);
    const foot = footOf(head, v.at);
    const top = apply(ring, pinhole(head, [foot[0], 1.8, foot[2]]));
    const drawn = apply(worldMatrix(v), [STANDS[0] + v.at, STANDS[1] - 1.8 * LENS.perMetre]);
    near(top, drawn, 1e-6);
  }
});

test("leaning shows parallax: the far ropes slide less than he does", () => {
  const at = (x) => cameraFor({ camera: { x, rot: 0 }, zoom: 1, pan: 0, at: 0, offset: [0, 0] }, SCREENS[0]).project([0, 1, -3.15])[0];
  const slide = at(130) - at(0);
  assert.ok(slide > 20 && slide < 100, `far rope slid ${slide}`);
});

test("ducking lowers your eyes: he rises in view and the far ropes rise less", () => {
  const at = (y, p) => cameraFor({ camera: { x: 0, y, rot: 0 }, zoom: 1, pan: 0, at: 0, offset: [0, 0] }, SCREENS[0]).project(p)[1];
  const him = at(0, [0, 1.8, 0]) - at(-84, [0, 1.8, 0]);
  const rope = at(0, [0, 1, -3.15]) - at(-84, [0, 1, -3.15]);
  assert.ok(Math.abs(him - 84) < 1e-6, `he rose ${him}`);
  assert.ok(rope > 10 && rope < 60, `far rope rose ${rope}`);
});

test("standing still, the feet sit where the 2D view puts them", () => {
  const v = { camera: { x: 0, rot: 0 }, zoom: 1, pan: 0, at: 0, offset: [0, 0] };
  const { head, ring } = lensFor(v);
  near(apply(ring, pinhole(head, [0, 0, 0])), [STANDS[0], STANDS[1]], 1e-9);
  assert.deepEqual(FEET, [720, 720]);
});

test("on your stool you look across the ring at his corner, with nothing of it behind you", () => {
  const v = { camera: { x: 0, rot: 0 }, zoom: 1, pan: 0, at: 0, offset: [0, 0] };
  for (const half of SCREENS) {
    const cam = cameraFor(v, half, 1);
    const [x, y, depth] = cam.project([3.15, 0.56, 3.15]);
    assert.ok(depth > 7, `his corner is ${depth} m away`);
    assert.ok(Math.abs(x - 720) < half.w && Math.abs(y - 450) < half.h, `his corner is on screen at ${x}, ${y}`);
  }
});

test("holding elbows down ducks: your eyes drop and the picture rises, then comes back", () => {
  const half = { w: 720, h: 450, scale: 1 };
  const f = createFight({ mode: "all", tell: 0.6 });
  const v = createView();
  f.holds = ["elbows"];
  for (let i = 0; i < 60; i += 1) updateView(v, f, 1 / 60, { half, reduced: false });
  assert.ok(Math.abs(v.camera.y + 84) < 1, `ducked to ${v.camera.y}`);
  f.holds = [];
  for (let i = 0; i < 60; i += 1) updateView(v, f, 1 / 60, { half, reduced: false });
  assert.ok(Math.abs(v.camera.y) < 1, `stood up to ${v.camera.y}`);
});
