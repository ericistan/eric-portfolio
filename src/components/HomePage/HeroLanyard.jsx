import { Component, lazy, Suspense, useEffect, useState } from "react";

const Lanyard = lazy(() => import("../Lanyard.jsx"));

const CARD = {
  front: "/lanyard/card-front.webp",
  back: "/lanyard/card-back.webp",
  strap: "/lanyard/strap.webp",
};

// The live badge only runs where it can be dragged with a mouse and motion is
// welcome. Everyone else gets the flat card, which also shows while the
// three.js chunk loads.
const LIVE_QUERY =
  "(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

const hasWebGL = () => {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
};

export const useLiveLanyard = () => {
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!hasWebGL()) return undefined;
    const mq = window.matchMedia(LIVE_QUERY);
    const update = () => setLive(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return live;
};

// If the three.js chunk fails to load (offline, deploy mid-session), keep the
// flat card instead of letting the error reach the route boundary.
class LanyardBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Calls onReady once the lazy chunk has rendered, with a short wait so the
// card textures (small, same-origin) have loaded before the flat card fades.
const Ready = ({ onReady }) => {
  useEffect(() => {
    const timer = setTimeout(onReady, 300);
    return () => clearTimeout(timer);
  }, [onReady]);
  return null;
};

// Flat card: the fallback on touch, small screens, reduced motion and no
// WebGL, and the placeholder while the live badge loads.
export const HeroCard = ({ hidden }) => (
  <figure className="pointer-events-none w-full max-w-[280px]">
    <img
      src={CARD.front}
      alt="Eric Tan's portfolio badge: Design Engineer, Singapore"
      width={1024}
      height={1440}
      className={`aspect-[1024/1440] w-full rounded-[6px] transition-opacity duration-300 ${hidden ? "opacity-0" : "opacity-100"}`}
      fetchPriority="high"
      decoding="async"
    />
  </figure>
);

// Fills the whole hero box behind the text, so the card can swing without
// being cropped and the strap hangs from the box's top edge.
export const LiveLanyard = ({ visible, onReady }) => (
  <div
    aria-hidden="true"
    className={`absolute inset-0 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
  >
    <LanyardBoundary>
      <Suspense fallback={null}>
        <Lanyard
          frontImage={CARD.front}
          backImage={CARD.back}
          strapImage={CARD.strap}
          anchor="right"
          finish="metallic"
          cornerRadius={0.12}
          metal="graphite"
          size={0.62}
          strapLength={0.42}
          breeze={0.3}
        />
        <Ready onReady={onReady} />
      </Suspense>
    </LanyardBoundary>
  </div>
);
