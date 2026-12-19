import { useEffect, useLayoutEffect, useRef } from "react";
import { makeAftermath } from "./riveAftermath";
import { makeCard } from "./riveCard";
import { makeFighter, makeShadow } from "./riveFighter";
import { makeGloves } from "./riveGloves";
import { makeHall } from "./riveHall";
import { makeLens } from "./riveLens";
import { loadRive } from "./riveFile";

// Everything Rive draws in the fight, on one WebGL2 canvas over the whole
// stage (WebGL contexts are scarce, and the Rive Renderer is the one that
// draws soft edges). Layers draw back to front, each from its own artboards:
// the hall, his shadow, the Amateur, what each exchange leaves in the air,
// your gloves, the round card, the lens. A layer is
// { draw(frame), delete() }; frame carries the view, the fight, the stage size,
// the fight clock's step (dt, which stops for hit-stop), this frame's camera
// (cam, from hallLens.js), how much of him and your gloves still shows as you
// go back to your corner (figure, 1 to 0), the round card (card, see
// riveCard.js) and drawAt(artboard, matrix) in device pixels.
//
// hall, fighter, gloves: whether to draw the hall, his layers and your gloves
// (false when that part is forced to SVG). onReady once the first frame is
// drawn; onFail if WebGL2, the runtime or the file fails, or the context is lost.

const LAYERS = [
  { make: makeHall, when: "hall" },
  { make: makeShadow, when: "fighter" },
  { make: makeFighter, when: "fighter" },
  { make: makeAftermath, when: "lens" },
  { make: makeGloves, when: "gloves" },
  { make: makeCard, when: "lens" },
  { make: makeLens, when: "lens" },
];
// Device pixels per CSS pixel, at most: past this a phone fills pixels it cannot show.
const MAX_DPR = 2;

const RiveStage = ({ view: v, fight: f, half, camera, figure, reduced, hall, fighter, gloves, card = null, onReady, onFail }) => {
  const canvas = useRef(null);
  const stage = useRef(null);
  const report = useRef({ onReady, onFail });
  report.current = { onReady, onFail };

  useEffect(() => {
    let gone = false;
    let made = null;
    const fail = () => {
      if (gone) return;
      gone = true;
      stage.current = null;
      report.current.onFail();
    };
    const el = canvas.current;
    el.addEventListener("webglcontextlost", fail);
    loadRive()
      .then(({ file, runtime }) => {
        if (gone) return;
        const renderer = runtime.makeRenderer(el);
        if (!renderer) return fail();
        const source = file.getInstance();
        const matrix = new runtime.Mat2D();
        const drawAt = (artboard, m) => {
          [matrix.xx, matrix.xy, matrix.yx, matrix.yy, matrix.tx, matrix.ty] = m;
          renderer.save();
          renderer.transform(matrix);
          artboard.draw(renderer);
          renderer.restore();
        };
        made = { file, runtime, renderer, matrix, drawAt, layers: [], time: null, ready: false };
        made.layers = LAYERS.map(({ make, when }) => ({ when, layer: make(source, runtime) }));
        stage.current = made;
      })
      .catch(fail);
    return () => {
      gone = true;
      stage.current = null;
      el.removeEventListener("webglcontextlost", fail);
      if (!made) return;
      for (const { layer } of made.layers) layer.delete();
      made.matrix.delete();
      // Give the context back now rather than at garbage collection, so the
      // title's stage and the fight's never hold two at once.
      const gl = el.getContext("webgl2");
      made.renderer.delete();
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      made.file.cleanup();
    };
  }, []);

  useLayoutEffect(() => {
    const s = stage.current;
    const el = canvas.current;
    if (!s || !v.left) return;
    const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    const w = Math.round(half.w * 2 * half.scale * dpr);
    const h = Math.round(half.h * 2 * half.scale * dpr);
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    }

    // The fight's clock, which stops for hit-stop; a new round starts it again at 0.
    const dt = s.time === null || v.time < s.time ? 0 : v.time - s.time;
    s.time = v.time;
    const frame = { v, f, half, dpr, dt, reduced, cam: camera, figure, card, drawAt: s.drawAt };
    const on = { hall, fighter, gloves, lens: true };

    s.renderer.clear();
    for (const { when, layer } of s.layers) if (on[when]) layer.draw(frame);
    s.renderer.flush();
    s.runtime.resolveAnimationFrame();
    if (!s.ready) {
      s.ready = true;
      requestAnimationFrame(() => stage.current === s && report.current.onReady());
    }
  });

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
};

export default RiveStage;
