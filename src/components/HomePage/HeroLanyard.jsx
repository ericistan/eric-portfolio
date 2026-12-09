import { Component, lazy, Suspense, useEffect, useLayoutEffect, useState } from "react";
import { LIVE_QUERY } from "../../lib/lanyardQuery";

const Lanyard = lazy(() => import("../Lanyard.jsx"));

const CARD = {
  front: "/lanyard/card-front.webp",
  back: "/lanyard/card-back.webp",
  strap: "/lanyard/strap.webp",
};

// The live badge only runs where it can be dragged with a mouse and motion is
// welcome. Everyone else gets the flat card.
const hasWebGL = () => {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
};

// Synchronous check, for callers that need the answer before useLiveLanyard
// has run its effect.
export const canRunLive = () => window.matchMedia(LIVE_QUERY).matches && hasWebGL();

// Layout effect, so the flat card is already hidden on the first client paint
// (client-side navigation has no pre-paint script to do it).
export const useLiveLanyard = () => {
  const [live, setLive] = useState(false);
  useLayoutEffect(() => {
    // React owns the flat card from here; drop the pre-paint hide.
    document.documentElement.classList.remove("lanyard-live");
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
  componentDidCatch() {
    this.props.onFail?.();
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
// WebGL, or if the live badge fails to load.
export const HeroCard = ({ hidden }) => (
  <figure className="pointer-events-none w-full max-w-[280px]">
    <img
      src={CARD.front}
      alt="Eric Tan's portfolio badge: Design Engineer, Singapore"
      width={1024}
      height={1440}
      data-flat-card
      className={`aspect-[1024/1440] w-full rounded-[6px] transition-opacity duration-300 ${hidden ? "opacity-0" : "opacity-100"}`}
      fetchPriority="high"
      decoding="async"
    />
  </figure>
);

// Outline of the badge at its resting place, shown only if the three.js chunk
// is slow (it waits 400ms before appearing). The numbers mirror Lanyard's
// framing for size 0.7, strapLength 0.34 and anchor "right": the card is 70%
// of the box tall, its top sits 23.9% down, centred 73% across. The badge swings
// in and settles into it as it fades.
const BadgeSkeleton = ({ hidden }) => (
  <div
    className={`absolute inset-0 transition-opacity duration-200 ease-out ${hidden ? "opacity-0" : ""}`}
  >
    <div className="badge-skeleton absolute inset-0">
      <span className="absolute left-[73%] top-0 h-[23.9%] w-px bg-rule" />
      <span className="absolute left-[73%] top-[23.9%] h-[70%] -translate-x-1/2 rounded-[4.1%/2.9%] border border-rule bg-pill/60 aspect-[1.6/2.25]" />
    </div>
  </div>
);

// Fills the whole hero box behind the text, so the card can swing without
// being cropped and the strap hangs from the box's top edge.
export const LiveLanyard = ({ visible, onReady, onFail }) => (
  <div aria-hidden="true" className="absolute inset-0">
    <BadgeSkeleton hidden={visible} />
    <div
      className={`absolute inset-0 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
    >
      <LanyardBoundary onFail={onFail}>
        <Suspense fallback={null}>
          <Lanyard
            frontImage={CARD.front}
            backImage={CARD.back}
            strapImage={CARD.strap}
            anchor="right"
            finish="metallic"
            cornerRadius={0.12}
            metal="graphite"
            size={0.7}
            strapLength={0.34}
            breeze={0.3}
          />
          <Ready onReady={onReady} />
        </Suspense>
      </LanyardBoundary>
    </div>
  </div>
);
