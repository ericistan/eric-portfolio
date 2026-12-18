import { useEffect, useLayoutEffect, useRef } from "react";
import { FIGHTER, compose, translate, worldMatrix } from "./view";

// The Amateur as a Rive rig (/rive/sparring.riv, artboard and state machine
// "Amateur"), drawn on a canvas that sits exactly where the SVG fighter is.
// view.js still picks the pose and keeps the clock: this only tells Rive
// which pose to move into, and holds Rive still while the picture is held.
//
// View model contract: pose (number, index into POSES), circling (number,
// 0 to 1, the shuffle shows from 0.35), calm (boolean, no idle bounce).

const POSES = [
  "stance", "jabHead", "crossHead", "hookHead", "uppercutHead", "leadUppercutHead", "jabBody", "crossBody", "hookBody", "uppercutBody",
  "jab", "punch", "hook", "uppercut", "leadUppercut", "jabLow", "punchBody", "hookLow", "uppercutLow",
  "dodgeLeft", "dodgeRight", "hit", "hitRight", "open", "openRight", "blockLeft", "blockRight", "tired", "taunt", "down",
];
const SIZE = [480, 600];
const BOX = [40, 20]; // where the 400 x 560 fighter box starts in the artboard
const SRC = "/rive/sparring.riv";

let runtime = null;
const loadRuntime = () =>
  (runtime ??= Promise.all([import("@rive-app/canvas-lite"), import("@rive-app/canvas-lite/rive.wasm?url")]).then(([rive, wasm]) => {
    rive.RuntimeLoader.setWasmUrl(wasm.default);
    return rive;
  }));

// Artboard units to CSS px on the stage: the stage's cover fit, your head, then the fighter's box.
const matrixFor = (v, half, shift = [0, 0]) =>
  [
    [half.scale, 0, 0, half.scale, (half.w - 720) * half.scale, (half.h - 450) * half.scale],
    worldMatrix(v),
    translate(FIGHTER.x + v.at + shift[0], FIGHTER.y + shift[1]),
    [FIGHTER.scale, 0, 0, FIGHTER.scale, 0, 0],
    translate(-BOX[0], -BOX[1]),
  ].reduce(compose);

// Splits out the uniform scale so the canvas can be sized to it and stay sharp.
const place = (el, m) => {
  const k = Math.hypot(m[0], m[1]);
  el.style.transform = `matrix(${m[0] / k}, ${m[1] / k}, ${m[2] / k}, ${m[3] / k}, ${m[4]}, ${m[5]})`;
  return k;
};

const RiveBoxer = ({ view: v, half, hold, reduced, onReady, onFail }) => {
  const canvas = useRef(null);
  const ghost = useRef(null);
  const rive = useRef(null);
  const sent = useRef({});
  const size = useRef(0);
  const report = useRef({ onReady, onFail });
  report.current = { onReady, onFail };

  useEffect(() => {
    let gone = false;
    let made = null;
    loadRuntime()
      .then(({ Rive, Layout, Fit, Alignment }) => {
        if (gone) return;
        made = new Rive({
          src: SRC,
          canvas: canvas.current,
          artboard: "Amateur",
          stateMachine: "Amateur",
          autoplay: true,
          autoBind: true,
          shouldDisableRiveListeners: true,
          layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
          onLoad: () => {
            if (gone) return;
            const vm = made.viewModelInstance;
            if (!vm) return report.current.onFail();
            rive.current = { r: made, pose: vm.number("pose"), circling: vm.number("circling"), calm: vm.boolean("calm") };
            // Show it once it has drawn the pose it was given.
            requestAnimationFrame(() => requestAnimationFrame(() => !gone && report.current.onReady()));
          },
          onLoadError: () => !gone && report.current.onFail(),
        });
      })
      .catch(() => !gone && report.current.onFail());
    return () => {
      gone = true;
      rive.current = null;
      made?.cleanup();
    };
  }, []);

  useLayoutEffect(() => {
    const k = place(canvas.current.parentNode, matrixFor(v, half));
    // Resize the drawing surface only when the scale really changes (a resize, not every frame).
    if (Math.abs(k - size.current) > 0.01) {
      size.current = k;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const el of [canvas.current, ghost.current]) {
        el.width = Math.round(SIZE[0] * k * dpr);
        el.height = Math.round(SIZE[1] * k * dpr);
        el.style.width = `${SIZE[0] * k}px`;
        el.style.height = `${SIZE[1] * k}px`;
      }
      rive.current?.r.drawFrame();
    }

    const h = rive.current;
    if (h) {
      const next = { pose: Math.max(0, POSES.indexOf(v.key)), circling: reduced ? 0 : v.stride, calm: reduced, hold };
      const was = sent.current;
      if (next.pose !== was.pose) h.pose.value = next.pose;
      if (next.circling !== was.circling) h.circling.value = next.circling;
      if (next.calm !== was.calm) h.calm.value = next.calm;
      // Hit-stop and pause: Rive's clock stops with the picture.
      if (next.hold && !was.hold) h.r.pause();
      else if (!next.hold && was.hold) h.r.play();
      sent.current = next;
    }

    // Double vision after a hit: a faint, offset copy of what Rive last drew.
    const g = ghost.current;
    g.style.opacity = v.ghost * 0.4;
    if (v.ghost > 0) {
      place(g, matrixFor(v, half, [v.ghost * 34, -v.ghost * 10]));
      const ctx = g.getContext("2d");
      ctx.clearRect(0, 0, g.width, g.height);
      ctx.drawImage(canvas.current, 0, 0);
    }
  });

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-0 left-0 origin-top-left">
        <canvas ref={canvas} className="block" />
      </div>
      <canvas ref={ghost} className="absolute top-0 left-0 origin-top-left" style={{ opacity: 0 }} />
    </div>
  );
};

export default RiveBoxer;
