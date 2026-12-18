import { useEffect, useLayoutEffect, useRef } from "react";
import { PUNCHES } from "./rules";
import { loadRive } from "./riveFile";

// Your gloves as a Rive rig (artboard and state machine "Glove" in
// /rive/sparring.riv): one artboard drawn twice on one canvas that covers the
// stage, the right hand mirrored. view.js still decides where each glove is
// (v.left, v.right); Rive animates what happens inside the glove, on the
// fight's own clock (v.time), so hit-stop and pause hold it still.
//
// View model contract ("Glove", one instance per hand):
//   action  number  0 guard, 1 side block, 2 high guard, 3 elbows down, 4 jab, 5 cross, 6 hook, 7 uppercut
//   wear    number  0 to 3, from your health: the tape frays and the guard sags
//   calm    boolean reduced motion: no breathing bob, no smear
//   land, blocked, slipped, jolt  triggers: your punch landed, hit his gloves,
//                   was slipped; his punch hit your guard

const PUNCH = { jab: 4, cross: 5, hook: 6, uppercut: 7 };
const SIDES = ["left", "right"];
const FIST = [220, 200]; // the middle of the fist in the artboard, the SVG glove's origin
const LATE = { left: 0, right: 0.6 }; // seconds: the two guards breathe out of step

const actionOf = (f, side) => {
  if (f.punching?.hand === side) return PUNCH[f.punching.type];
  const held = f.punching ? null : f.holds.at(-1);
  if (held === "elbows") return 3;
  if (held === "highGuard") return 2;
  return held === (side === "left" ? "blockLeft" : "blockRight") ? 1 : 0;
};

const wearOf = (health) => (health >= 75 ? 0 : health >= 50 ? 1 : health >= 25 ? 2 : 3);

const BRACED = { blockLeft: ["left"], blockRight: ["right"], elbows: SIDES, guarded: SIDES };

// What met what since the last frame, read from the fight's state rather than
// its events so a frame React skips loses nothing. A punch that lands squashes
// on the frame of the thud and the hit-stop.
const impactsOf = (f, was) => {
  const out = [];
  const p = f.punching;
  if (was.lands && (p !== was.punch || !p.lands)) out.push([was.punch.hand, "land"]);
  if (p && p !== was.punch) {
    if (p.dodged) out.push([p.hand, "slipped"]);
    else if (!p.lands) out.push([p.hand, "blocked"]); // thrown too early: it meets his gloves
  }
  if (f.verdict && f.attack && (f.verdict !== was.verdict || f.thrown !== was.thrown)) {
    const half = f.verdict === "half" ? PUNCHES[f.attack.punch].partial : null;
    for (const side of BRACED[half ?? f.verdict] ?? []) out.push([side, "jolt"]);
  }
  return out;
};

// Artboard units to device pixels, as [a, b, c, d, e, f]: the stage's cover
// fit, then where view.js put the glove, exactly as PlayerGlove's transform.
const gloveMatrix = (g, side, half, dpr) => {
  const k = half.scale * dpr;
  const turn = (g.rot * Math.PI) / 180;
  const sx = side === "right" ? -g.scale : g.scale;
  const [a, b, c, d] = [Math.cos(turn) * sx, Math.sin(turn) * sx, -Math.sin(turn) * g.scale, Math.cos(turn) * g.scale];
  const e = g.x - FIST[0] * a - FIST[1] * c + half.w - 720;
  const f = g.y - FIST[0] * b - FIST[1] * d + half.h - 450;
  return [a * k, b * k, c * k, d * k, e * k, f * k];
};

const RiveGloves = ({ view: v, fight: f, half, reduced, onReady, onFail }) => {
  const canvas = useRef(null);
  const rig = useRef(null);
  const report = useRef({ onReady, onFail });
  report.current = { onReady, onFail };

  useEffect(() => {
    let gone = false;
    let made = null;
    loadRive()
      .then(({ file, runtime }) => {
        if (gone) return;
        const source = file.getInstance();
        const model = source.viewModelByName("Glove");
        const renderer = runtime.makeRenderer(canvas.current);
        const hands = {};
        made = { file, runtime, renderer, hands, seen: {}, time: null, ready: false };
        for (const side of SIDES) {
          const artboard = source.artboardByName("Glove");
          const machine = new runtime.StateMachineInstance(artboard.stateMachineByName("Glove"), artboard);
          const vm = model.defaultInstance();
          machine.bindViewModelInstance(vm);
          artboard.bindViewModelInstance(vm);
          hands[side] = {
            artboard, machine, vm,
            action: vm.number("action"), wear: vm.number("wear"), calm: vm.boolean("calm"),
            late: LATE[side], sent: {},
          };
        }
        rig.current = made;
      })
      .catch(() => !gone && report.current.onFail());
    return () => {
      gone = true;
      rig.current = null;
      if (!made) return;
      for (const h of Object.values(made.hands)) {
        h.machine.delete();
        h.vm.unref?.();
        h.artboard.delete();
      }
      made.renderer.delete();
      made.file.cleanup();
    };
  }, []);

  useLayoutEffect(() => {
    const r = rig.current;
    const el = canvas.current;
    if (!r || !v.left) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(half.w * 2 * half.scale * dpr);
    const h = Math.round(half.h * 2 * half.scale * dpr);
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    }

    // The fight's clock, which stops for hit-stop; a new round starts it again at 0.
    const dt = r.time === null || v.time < r.time ? 0 : v.time - r.time;
    r.time = v.time;
    const hits = impactsOf(f, r.seen);
    r.seen = { punch: f.punching, lands: f.punching?.lands, verdict: f.verdict, thrown: f.thrown };

    r.renderer.clear();
    for (const side of SIDES) {
      const hand = r.hands[side];
      const next = { action: actionOf(f, side), wear: wearOf(f.me), calm: reduced };
      const was = hand.sent;
      // A second punch from the same fist straight after the first: start it over.
      if (next.action >= 4 && next.action === was.action && f.punching !== was.punch) {
        hand.action.value = 0;
        hand.machine.advanceAndApply(0);
      }
      if (next.action !== was.action || f.punching !== was.punch) hand.action.value = next.action;
      if (next.wear !== was.wear) hand.wear.value = next.wear;
      if (next.calm !== was.calm) hand.calm.value = next.calm;
      hand.sent = { ...next, punch: f.punching };
      for (const [s, kind] of hits) {
        // With reduced motion a landed punch gets the small, quick squash.
        if (s === side) hand.vm.trigger(reduced && kind === "land" ? "blocked" : kind).trigger();
      }
      // The second hand joins the breathing a beat late.
      const late = Math.min(hand.late, dt);
      hand.late -= late;
      hand.machine.advanceAndApply(dt - late);

      r.renderer.save();
      r.renderer.transform(...gloveMatrix(v[side], side, half, dpr));
      hand.artboard.draw(r.renderer);
      r.renderer.restore();
    }
    r.runtime.resolveAnimationFrame();
    if (!r.ready) {
      r.ready = true;
      requestAnimationFrame(() => rig.current === r && report.current.onReady());
    }
  });

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
};

export default RiveGloves;
