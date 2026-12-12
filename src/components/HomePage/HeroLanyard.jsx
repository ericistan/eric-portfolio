import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import { LIVE_QUERY, MOTION_QUERY } from "../../lib/lanyardQuery";

const Lanyard = lazy(() => import("../Lanyard.jsx"));

const CARD = {
  front: "/lanyard/card-front.webp",
  back: "/lanyard/card-back.webp",
  strap: "/lanyard/strap.webp",
};

// Phone faces: the same card with fewer, bigger elements, so the type stays
// readable at ~215px wide. Used by the "top" badge and by the flat card
// wherever the live "side" badge would not run.
const CARD_MOBILE = {
  front: "/lanyard/card-front-mobile.webp",
  back: "/lanyard/card-back-mobile.webp",
};
const NOT_SIDE_MEDIA =
  "not all and (min-width: 1024px) and (hover: hover) and (pointer: fine)";

// The live badge runs wherever motion is welcome and WebGL exists: on the
// right of the hero with a mouse ("side"), or at the top of it on touch and
// small screens ("top"). Everyone else gets the flat card.
const hasWebGL = () => {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
};

const liveMode = () => {
  if (window.matchMedia(LIVE_QUERY).matches) return "side";
  return window.matchMedia(MOTION_QUERY).matches ? "top" : null;
};

// Synchronous check, for callers that need the answer before useLiveLanyard
// has run its effect.
export const canRunLive = () => liveMode() !== null && hasWebGL();

// Layout effect, so the flat card is already hidden on the first client paint
// (client-side navigation has no pre-paint script to do it).
// Returns "side", "top" or null.
export const useLiveLanyard = () => {
  const [mode, setMode] = useState(null);
  useLayoutEffect(() => {
    // React owns the flat card from here; drop the pre-paint classes.
    document.documentElement.classList.remove("lanyard-live", "lanyard-top");
    if (!hasWebGL()) return undefined;
    const queries = [
      window.matchMedia(LIVE_QUERY),
      window.matchMedia(MOTION_QUERY),
    ];
    const update = () => setMode(liveMode());
    update();
    queries.forEach((mq) => mq.addEventListener("change", update));
    return () =>
      queries.forEach((mq) => mq.removeEventListener("change", update));
  }, []);
  return mode;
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

export const CARD_ALT = "Eric Tan's portfolio badge: Design Engineer";
// Flat card: the fallback for reduced motion and no WebGL, or if the live
// badge fails to load. A tap flips it to the back. While the live badge is up
// it stays hidden ("side": keeps its space beside the text; "top": gone, the
// badge sits above the text instead).
export const HeroCard = ({ hidden, collapsed }) => {
  const [flipped, setFlipped] = useState(false);

  return (
    <figure
      data-hero-card
      className={`w-full max-w-[280px] ${collapsed ? "hidden" : ""}`}
    >
      <button
        type="button"
        data-flat-card
        aria-label="Flip badge"
        aria-pressed={flipped}
        inert={hidden}
        onClick={() => setFlipped((f) => !f)}
        className={`hero-card-flip pointer-events-auto block aspect-[1024/1440] w-full cursor-pointer touch-manipulation rounded-[6px] transition-[opacity,scale] duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint active:scale-[0.98] ${hidden ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        <span className="hero-card-inner block size-full">
          <picture className="contents">
            <source media={NOT_SIDE_MEDIA} srcSet={CARD_MOBILE.front} />
            <img
              src={CARD.front}
              alt={CARD_ALT}
              width={1024}
              height={1440}
              className="hero-card-face hero-card-face-front size-full rounded-[6px]"
              fetchPriority="high"
              decoding="async"
            />
          </picture>
          <picture className="contents">
            <source media={NOT_SIDE_MEDIA} srcSet={CARD_MOBILE.back} />
            <img
              src={CARD.back}
              alt=""
              width={1024}
              height={1440}
              className="hero-card-face hero-card-face-back absolute inset-0 size-full rounded-[6px]"
              decoding="async"
            />
          </picture>
        </span>
      </button>
      {hidden && <figcaption className="sr-only">{CARD_ALT}</figcaption>}
    </figure>
  );
};

// Where the badge rests in its box, per placement. Numbers mirror Lanyard's
// framing: size is the card's share of the box height, the strap runs from
// the top edge to `top`, and `x` is the strap's horizontal position.
const PLACEMENTS = {
  // Desktop starts ~52deg off rest (the default is 90) and settles faster
  // than the stock physics, then hangs still with no idle sway.
  side: {
    anchor: "right",
    size: 0.7,
    strapLength: 0.34,
    x: 73,
    top: 23.9,
    faces: CARD,
    motion: { intro: 0.9, damping: 0.65, breeze: 0.15 },
  },
  // On phones the badge fills more of the screen, so it starts only ~17deg
  // off rest, settles faster and sways less.
  top: {
    anchor: "center",
    size: 0.77,
    strapLength: 0.12,
    x: 50,
    top: 16,
    faces: CARD_MOBILE,
    motion: { intro: 0.3, damping: 0.65, breeze: 0.15 },
  },
};

// Outline of the badge at its resting place, shown only if the three.js chunk
// is slow (it waits 400ms before appearing). The badge swings in and settles
// into it as it fades.
const BadgeSkeleton = ({ hidden, x, top, size }) => (
  <div
    className={`absolute inset-0 transition-opacity duration-200 ease-out ${hidden ? "opacity-0" : ""}`}
  >
    <div className="badge-skeleton absolute inset-0">
      <span
        className="absolute top-0 w-px bg-rule"
        style={{ left: `${x}%`, height: `${top}%` }}
      />
      <span
        className="absolute -translate-x-1/2 rounded-[4.1%/2.9%] border border-rule bg-pill/60 aspect-[1.6/2.25]"
        style={{ left: `${x}%`, top: `${top}%`, height: `${size * 100}%` }}
      />
    </div>
  </div>
);

// Fills its positioned parent (the whole hero box on "side", the slot above
// the headline on "top"), so the card can swing without being cropped and the
// strap hangs from the top edge.
export const LiveLanyard = ({
  placement = "side",
  visible,
  onReady,
  onFail,
}) => {
  const { anchor, size, strapLength, x, top, faces, motion } =
    PLACEMENTS[placement];
  return (
    <div aria-hidden="true" className="absolute inset-0">
      <BadgeSkeleton hidden={visible} x={x} top={top} size={size} />
      <div
        className={`absolute inset-0 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
      >
        <LanyardBoundary onFail={onFail}>
          <Suspense fallback={null}>
            <Lanyard
              frontImage={faces.front}
              backImage={faces.back}
              strapImage={CARD.strap}
              anchor={anchor}
              finish="metallic"
              cornerRadius={0.12}
              metal="graphite"
              size={size}
              strapLength={strapLength}
              breeze={0.3}
              {...motion}
            />
            <Ready onReady={onReady} />
          </Suspense>
        </LanyardBoundary>
      </div>
    </div>
  );
};
