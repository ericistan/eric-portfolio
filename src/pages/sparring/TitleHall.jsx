import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cameraFor } from "./hallLens";
import RiveStage from "./RiveStage";
import { createFight } from "./rules";
import { createView, updateView } from "./view";

// The hall behind the title card: the same Rive stage as the fight, with the
// ring empty and lit, the camera turning slowly round it. No sound starts
// here. It fades in once Rive has drawn and stays the plain ground if Rive
// can't draw (?ring=svg, ?fighter=svg, no WebGL2, a lost context). Leaving the
// title unmounts it, and RiveStage gives its WebGL context back, so the fight
// never runs beside a second one.
const DRIFT = { turn: 160, period: 70 }; // ring units of turn either way, seconds for a full sweep

const TitleHall = ({ reduced }) => {
  const box = useRef(null);
  const half = useRef({ w: 720, h: 450, scale: 1 });
  const fight = useRef(null);
  fight.current ??= createFight({ mode: "basics", tell: 0.6 });
  const view = useRef(null);
  view.current ??= createView("taunt");
  const [on, setOn] = useState(false);
  const [shown, setShown] = useState(false);
  const [, draw] = useState(0);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setOn(q.get("ring") !== "svg" && q.get("fighter") !== "svg");
  }, []);

  useLayoutEffect(() => {
    const measure = () => {
      const { width, height } = box.current.getBoundingClientRect();
      const scale = Math.max(width / 1440, height / 900);
      half.current = { w: width / scale / 2, h: height / scale / 2, scale };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!on) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const v = view.current;
      updateView(v, fight.current, dt, { half: half.current, reduced, intro: true });
      v.pan = reduced ? 0 : Math.sin((v.time / DRIFT.period) * 2 * Math.PI) * DRIFT.turn;
      draw((n) => n + 1);
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [on, reduced]);

  const v = view.current;
  return (
    <div
      ref={box}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 ${reduced ? "" : "transition-opacity duration-700 ease-out"} ${shown ? "opacity-100" : "opacity-0"}`}
    >
      {on && v.drawn && (
        <RiveStage
          view={v}
          fight={fight.current}
          half={half.current}
          camera={cameraFor(v, half.current, 0)}
          figure={0}
          reduced={reduced}
          hall
          fighter={false}
          gloves={false}
          onReady={() => setShown(true)}
          onFail={() => {
            setOn(false);
            setShown(false);
          }}
        />
      )}
    </div>
  );
};

export default TitleHall;
