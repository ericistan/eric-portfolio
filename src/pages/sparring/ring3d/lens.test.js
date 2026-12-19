// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { FEET, STANDS, apply, worldMatrix } from "../view.js";
import { LENS, footOf, lensFor, pinhole } from "./lens.js";

const heads = [];
for (const x of [-130, -40, 0, 75, 130])
  for (const rot of [-9, 0, 4, 9])
    for (const zoom of [0.82, 0.918, 1])
      for (const pan of [0, 300, -1700, 5000])
        for (const at of [-130, 0, 14])
          for (const y of [0, -84]) heads.push({ camera: { x, y, rot }, zoom, pan, at, offset: [x / 20, -rot] });

const near = (a, b, within) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < within, `${a} vs ${b}`);

test("the floor under him lands on his drawn feet for every lean, roll, zoom, turn and drift", () => {
  for (const v of heads) {
    const { head, ring } = lensFor(v);
    near(apply(ring, pinhole(head, footOf(head, v.at))), apply(worldMatrix(v), [STANDS[0] + v.at, STANDS[1]]), 1e-6);
  }
});

test("a 3D man his height would be drawn his size, so the floor and the fighter share a scale", () => {
  for (const v of heads) {
    const { head, ring } = lensFor(v);
    const foot = footOf(head, v.at);
    const top = apply(ring, pinhole(head, [foot[0], 1.8, foot[2]]));
    const drawn = apply(worldMatrix(v), [STANDS[0] + v.at, STANDS[1] - 1.8 * LENS.perMetre]);
    near(top, drawn, 1e-6);
  }
});

test("leaning shows parallax: the far ropes slide less than he does", () => {
  const at = (x) => {
    const { head, ring } = lensFor({ camera: { x, rot: 0 }, zoom: 1, pan: 0, at: 0, offset: [0, 0] });
    return apply(ring, pinhole(head, [0, 1, -3.15]))[0];
  };
  const slide = at(130) - at(0);
  assert.ok(slide > 20 && slide < 100, `far rope slid ${slide}`);
});

test("ducking lowers your eyes: he rises in view and the far ropes rise less", () => {
  const at = (y, p) => {
    const { head, ring } = lensFor({ camera: { x: 0, y, rot: 0 }, zoom: 1, pan: 0, at: 0, offset: [0, 0] });
    return apply(ring, pinhole(head, p))[1];
  };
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
