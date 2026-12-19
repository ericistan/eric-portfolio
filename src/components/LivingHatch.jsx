import { useEffect, useRef, useState } from "react";
import { useSafeReducedMotion } from "../lib/useSafeReducedMotion.js";
import { createLivingHatch } from "../lib/livingHatch.js";

// Wide screens only (desktops, landscape tablets): enough gutter around the
// content boxes for the animals to be seen. Phones keep the still CSS hatch.
const WIDE = "(min-width: 1024px)";

const useWide = () => {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const sync = () => setWide(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return wide;
};

// Canvas twin of the frame-stack hatch with sea life in it. The CSS hatch
// stays as the server render and the fallback (reduced motion, narrow
// screens); once the canvas is running, PageFrame hides the CSS one (data-living).
const LivingHatch = ({ groundRef, onLive }) => {
  const canvasRef = useRef(null);
  const reduced = useSafeReducedMotion();
  const wide = useWide();
  const enabled = wide && !reduced;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ground = groundRef.current;
    if (!enabled || !canvas || !ground || !canvas.getContext) return;
    const destroy = createLivingHatch(canvas, ground);
    onLive(true);
    return () => {
      destroy();
      onLive(false);
    };
  }, [enabled, groundRef, onLive]);

  if (!enabled) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full select-none"
    />
  );
};

export default LivingHatch;
