import { useEffect, useRef } from "react";
import {
  useRive,
  Layout,
  Fit,
  Alignment,
  RuntimeLoader,
} from "@rive-app/react-canvas-lite";
import riveWasmUrl from "@rive-app/canvas-lite/rive.wasm?url";

// Serve the runtime from our own build, not unpkg.
RuntimeLoader.setWasmUrl(riveWasmUrl);

// Rive pose layer for a tools-box character. matter-js moves and rotates
// the wrapper; this file only drives the pose, through the view model bound
// to the artboard's state machine, which shares the artboard's name (hit,
// impact, direction, upright, buried, hover).
//
// The canvas fills the wrapper, which is sized to the artboard, so the
// drawing and the physics body share one box. Fit.Contain ignores the
// Layout min/max bounds here, so don't use them to add room around it.

const RiveFigure = ({ src, artboard, onReady, onError }) => {
  const callbacks = useRef({ onReady, onError });
  callbacks.current = { onReady, onError };

  const { rive, RiveComponent } = useRive({
    src,
    artboard,
    stateMachine: artboard,
    autoplay: true,
    autoBind: true,
    shouldDisableRiveListeners: true,
    layout: new Layout({
      fit: Fit.Contain,
      alignment: Alignment.BottomCenter,
    }),
    onLoadError: () => callbacks.current.onError?.(),
  });

  useEffect(() => {
    if (!rive) return;
    const vm = rive.viewModelInstance;
    if (!vm) {
      callbacks.current.onError?.();
      return;
    }
    const impact = vm.number("impact");
    const direction = vm.number("direction");
    const hit = vm.trigger("hit");
    // walking and flip (0 faces right, 1 faces left) drive the idle walk.
    const flags = {
      upright: vm.boolean("upright"),
      buried: vm.boolean("buried"),
      hover: vm.boolean("hover"),
      walking: vm.boolean("walking"),
      flip: vm.number("flip"),
    };
    callbacks.current.onReady?.({
      hit(strength, side) {
        if (impact) impact.value = strength;
        if (direction) direction.value = side;
        hit?.trigger();
      },
      set(name, value) {
        if (flags[name]) flags[name].value = value;
      },
    });
    return () => callbacks.current.onReady?.(null);
  }, [rive]);

  return <RiveComponent aria-hidden="true" className="absolute inset-0" />;
};

export default RiveFigure;
