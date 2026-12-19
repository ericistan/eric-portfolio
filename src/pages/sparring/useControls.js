import { useEffect, useRef } from "react";
import { press, release } from "./rules";
import { TOUCH, createTouches, touchCancel, touchDown, touchMove, touchTick, touchUp } from "./touch";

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

// Touch (touch.js): each half of the screen is that hand. A finger held still
// blocks, a swipe slips or tucks the elbows in, a quick tap throws that fist.
// Mouse: left and right click are the two fists.
export const usePointer = (fight) => {
  const touches = useRef(null);
  touches.current ??= createTouches();
  const timers = useRef(new Set());

  const send = (actions) => {
    for (const [kind, action] of actions) (kind === "press" ? press : release)(fight.current, action);
  };
  const now = () => performance.now() / 1000;
  const isOpen = () => fight.current.phase === "open";
  // Check again once a finger could have been still for long enough.
  const later = () => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      send(touchTick(touches.current, now()));
    }, TOUCH.hold * 1000 + 5);
    timers.current.add(id);
  };
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const onPointerDown = (e) => {
    if (e.pointerType === "mouse") {
      if (e.button === 0) press(fight.current, "left");
      if (e.button === 2) press(fight.current, "right");
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    // The first finger of a fresh touch: forget any finger lifted while paused.
    if (e.isPrimary) touches.current = createTouches();
    const left = e.clientX < window.innerWidth / 2;
    send(touchDown(touches.current, { id: e.pointerId, x: e.clientX, y: e.clientY, t: now(), left, open: isOpen() }));
    later();
  };

  const onPointerMove = (e) => {
    if (e.pointerType === "mouse") return;
    send(touchMove(touches.current, { id: e.pointerId, x: e.clientX, y: e.clientY, t: now() }));
    later();
  };

  const onPointerUp = (e) => {
    if (e.pointerType === "mouse") return;
    send(touchTick(touches.current, now()));
    send(touchUp(touches.current, { id: e.pointerId, t: now(), open: isOpen() }));
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: (e) => send(touchCancel(touches.current, { id: e.pointerId })),
    onContextMenu: (e) => e.preventDefault(),
  };
};
