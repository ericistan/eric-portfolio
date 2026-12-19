// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { coachSays } from "./coach.js";

const read = (punch, target, seen, hits) => ({ punch, target, seen, beaten: seen - hits, hits, times: [] });
const fight = (over) => ({ result: "points", mode: "all", tell: 0.6, repeats: 0, leaned: 0, reads: {}, ...over });
const reads = (...list) => Object.fromEntries(list.map((r) => [`${r.punch}:${r.target}`, r]));

test("names the punch that caught you most and its answer", () => {
  const f = fight({ result: "lost", reads: reads(read("jab", "head", 5, 1), read("cross", "head", 6, 4)) });
  assert.equal(coachSays(f), "He caught you with the cross four times. Slip left.");
});

test("a body shot is answered with the elbows", () => {
  const f = fight({ result: "down", reads: reads(read("hook", "body", 3, 2)) });
  assert.equal(coachSays(f), "He caught you with the hook to the body twice. Elbows down.");
});

test("a tie goes to the harder punch", () => {
  const f = fight({ result: "beaten", reads: reads(read("jab", "head", 4, 2), read("leadUppercut", "head", 3, 2)) });
  assert.equal(coachSays(f), "He caught you with the lead uppercut twice. Slip right.");
});

test("one hit in a loss is still worth naming", () => {
  const f = fight({ result: "lost", reads: reads(read("hook", "head", 2, 1)) });
  assert.equal(coachSays(f), "He caught you with the hook once. Block right.");
});

test("a loss with no hits taken is about hitting back", () => {
  const f = fight({ result: "lost", reads: reads(read("jab", "head", 4, 0)) });
  assert.equal(coachSays(f), "You made him miss and let him off. Hit back on the gold ring.");
});

test("a win with slipped repeats says switch fists", () => {
  const f = fight({ repeats: 3, reads: reads(read("jab", "head", 4, 1)) });
  assert.equal(coachSays(f), "He slipped your repeats. Switch fists every punch.");
});

test("a win behind the high guard says slip instead", () => {
  const f = fight({ leaned: 4, reads: reads(read("jab", "head", 4, 0)) });
  assert.equal(coachSays(f), "Too much high guard. Slip him and he opens up.");
});

test("a clean round on jab and cross moves you on to all nine tells", () => {
  const f = fight({ mode: "basics", reads: reads(read("jab", "head", 4, 0)) });
  assert.equal(coachSays(f), "You read every one. Now try all nine tells.");
});

test("a clean round on all nine shortens the tell", () => {
  assert.equal(coachSays(fight({ tell: 0.6 })), "You read every one. Take the tell time down to 0.45s.");
  assert.equal(coachSays(fight({ tell: 0.4 })), "You read every one. Take the tell time down to 0.30s.");
  const f = fight({ result: "down", tell: 0.75, reads: reads(read("cross", "head", 5, 1)) });
  assert.equal(coachSays(f), "Good round. Take the tell time down to 0.60s.");
});

test("at the fastest tell there is nothing left to raise", () => {
  assert.equal(coachSays(fight({ tell: 0.3 })), "You read every one. That’s him at his fastest.");
});
