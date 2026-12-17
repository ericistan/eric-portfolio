import { useEffect, useRef } from "react";
import { press, release } from "./rules";

// Physical key positions, so WASD stays under the left hand on any layout.
const KEYS = {
  KeyA: "slipLeft",
  KeyD: "slipRight",
  KeyQ: "blockLeft",
  KeyE: "blockRight",
  KeyW: "highGuard",
  ArrowUp: "highGuard",
  KeyS: "elbows",
  ArrowDown: "elbows",
  KeyJ: "left",
  KeyK: "right",
};
const SWIPE = 28;

export const useKeys = (fight, active, onPause) => {
  const pause = useRef(onPause);
  pause.current = onPause;

  useEffect(() => {
    if (!active) return;
    const down = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "Escape") pause.current();
      else if (KEYS[e.code]) {
        e.preventDefault();
        press(fight.current, KEYS[e.code]);
      }
    };
    const up = (e) => KEYS[e.code] && release(fight.current, KEYS[e.code]);
    const leave = () => pause.current();
    const hidden = () => document.hidden && pause.current();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", leave);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", leave);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [fight, active]);
};

// Touch: each half of the screen is that hand. It punches while he is open and
// blocks otherwise, both held is a high guard; a swipe slips, or tucks the elbows in. Mouse: left and right
// click are the two fists.
export const usePointer = (fight) => {
  const touches = useRef(new Map());
  const high = useRef(false);

  const syncHighGuard = () => {
    const holds = [...touches.current.values()].map((t) => t.hold);
    const both = holds.includes("blockLeft") && holds.includes("blockRight");
    if (both === high.current) return;
    high.current = both;
    (both ? press : release)(fight.current, "highGuard");
  };

  const onPointerDown = (e) => {
    if (e.pointerType === "mouse") {
      if (e.button === 0) press(fight.current, "left");
      if (e.button === 2) press(fight.current, "right");
      return;
    }
    const left = e.clientX < window.innerWidth / 2;
    if (fight.current.phase === "open") {
      press(fight.current, left ? "left" : "right");
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const hold = left ? "blockLeft" : "blockRight";
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY, hold });
    press(fight.current, hold);
    syncHighGuard();
  };

  const onPointerMove = (e) => {
    const touch = touches.current.get(e.pointerId);
    if (!touch || touch.swiped) return;
    const dx = e.clientX - touch.x;
    const dy = e.clientY - touch.y;
    if (Math.max(Math.abs(dx), dy) < SWIPE) return;
    touch.swiped = true;
    release(fight.current, touch.hold);
    touch.hold = null;
    syncHighGuard();
    if (dy > Math.abs(dx)) {
      touch.hold = "elbows";
      press(fight.current, "elbows");
    } else press(fight.current, dx < 0 ? "slipLeft" : "slipRight");
  };

  const onPointerUp = (e) => {
    const touch = touches.current.get(e.pointerId);
    if (touch?.hold) release(fight.current, touch.hold);
    touches.current.delete(e.pointerId);
    syncHighGuard();
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: onPointerUp,
    onContextMenu: (e) => e.preventDefault(),
  };
};
