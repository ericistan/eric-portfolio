// Whether the person is using touch or a mouse. Media queries are only the
// first guess: Samsung Internet reports hover and a fine pointer on phones,
// so a phone user agent also counts as touch. The input actually used then
// settles it: a touch switches to touch, a mouse move switches back. Pen and
// synthetic pointer events (no pointerType) are ignored.

const TOUCH_QUERY = "(hover: none), (pointer: coarse)";

let touch = null;
const listeners = new Set();

const onPointer = (e) => {
  if (e.pointerType !== "touch" && e.pointerType !== "mouse") return;
  const next = e.pointerType === "touch";
  if (next === touch) return;
  touch = next;
  for (const listener of listeners) listener(touch);
};

export const isTouch = () => {
  if (touch === null) {
    touch =
      window.matchMedia(TOUCH_QUERY).matches ||
      /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent);
    // Capture, so the mode is current before any element's own handler runs.
    window.addEventListener("pointerdown", onPointer, { capture: true, passive: true });
    window.addEventListener("pointermove", onPointer, { capture: true, passive: true });
  }
  return touch;
};

// Calls back with the new value whenever the input changes. Returns an
// unsubscribe function.
export const onTouchChange = (listener) => {
  isTouch();
  listeners.add(listener);
  return () => listeners.delete(listener);
};
