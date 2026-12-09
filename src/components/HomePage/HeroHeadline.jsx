import { useLayoutEffect, useRef, useState } from "react";
import StrokeText from "../StrokeText.jsx";
import TextType from "../TextType.jsx";

// First-visit hero headline: "Design" is drawn (React Bits StrokeText), "to"
// fades in, "pull request." is typed (React Bits TextType), then the cursor
// blinks twice and fades. The real text is always laid out underneath, so
// there is no layout shift and screen readers get the full line; the
// animated copies sit on top, aria-hidden, and are removed when done.

const TIMING = {
  draw: 0.7, // s, StrokeText draw
  toAt: 600, // ms, "to" fades in
  typeAt: 800, // ms, typing starts
  typeSpeed: 40, // ms per character
  hold: 1000, // ms, cursor blinks after typing
};

const DRAW_EASE = "power2.out";
// SVG presentation attributes don't resolve CSS variables, so the tokens are
// repeated here: --color-mint and --color-text-primary.
const MINT = "#5EF2B8";
const INK = "#DCE7E2";
const FADE = "opacity 200ms cubic-bezier(0.23, 1, 0.32, 1)";

export const headlineDuration = (typed) =>
  TIMING.typeAt + typed.length * TIMING.typeSpeed;

// Lines the StrokeText SVG up with the hidden word: the SVG's text sits on
// y=0 inside a viewBox that starts at the glyph box, so its top is the
// baseline plus viewBox.y.
const useAlignToBaseline = (markerRef, overlayRef, active) => {
  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return undefined;
    const align = () => {
      const svg = overlay.querySelector("svg");
      if (!svg || !svg.getAttribute("width")) return;
      const vb = svg.viewBox.baseVal;
      const baseline = markerRef.current.offsetTop;
      overlay.style.left = `${vb.x}px`;
      overlay.style.top = `${baseline + vb.y}px`;
      overlay.style.opacity = "1";
    };
    const observer = new ResizeObserver(align);
    observer.observe(overlay);
    align();
    return () => observer.disconnect();
  }, [markerRef, overlayRef, active]);
};

const DrawnWord = ({ word, playing, fading }) => {
  const wrapperRef = useRef(null);
  const markerRef = useRef(null);
  const overlayRef = useRef(null);
  const [font, setFont] = useState(null);

  useLayoutEffect(() => {
    if (!playing) return;
    const style = getComputedStyle(wrapperRef.current);
    setFont({
      size: parseFloat(style.fontSize),
      spacing: parseFloat(style.letterSpacing) || 0,
    });
  }, [playing]);

  useAlignToBaseline(markerRef, overlayRef, Boolean(playing && font));

  // Cross-fade to the real word at the end, so the mint outline eases out.
  useLayoutEffect(() => {
    if (fading && overlayRef.current) overlayRef.current.style.opacity = "0";
  }, [fading]);

  return (
    <span ref={wrapperRef} className="relative inline-block">
      <span className={playing && !fading ? "invisible" : undefined}>{word}</span>
      <span ref={markerRef} className="inline-block h-0 w-0" />
      {playing && font && (
        <span
          ref={overlayRef}
          aria-hidden="true"
          // w-max: the SVG is wider than the word (it carries stroke padding)
          // and StrokeText caps it at max-w-full, which would shrink it.
          className="absolute w-max opacity-0"
          style={{ transition: FADE }}
        >
          <StrokeText
            text={word}
            decorative
            fontSize={font.size}
            fontWeight={400}
            letterSpacing={font.spacing}
            strokeColor={MINT}
            fillColor={INK}
            strokeWidth={Math.max(1.2, font.size / 80)}
            drawDuration={TIMING.draw}
            stagger={0.04}
            fillDelay={0.05}
            ease={DRAW_EASE}
          />
        </span>
      )}
    </span>
  );
};

const TypedWords = ({ words, playing, fading }) => (
  <span className="relative inline-block whitespace-nowrap">
    <span className={playing && !fading ? "invisible" : undefined}>{words}</span>
    {playing && (
      <span
        aria-hidden="true"
        className={`absolute left-0 top-0 w-max ${fading ? "opacity-0" : "opacity-100"}`}
        style={{ transition: FADE }}
      >
        <TextType
          as="span"
          className="whitespace-nowrap!"
          text={words}
          loop={false}
          typingSpeed={TIMING.typeSpeed}
          initialDelay={TIMING.typeAt}
          cursorStyle="bar"
          cursorColor="var(--color-mint)"
          cursorBlinkDuration={0.5}
        />
      </span>
    )}
  </span>
);

const FadedWord = ({ word, playing }) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!playing || !ref.current) return;
    ref.current.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 200,
      delay: TIMING.toAt,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)",
      fill: "backwards",
    });
  }, [playing]);
  return (
    <span ref={ref} className="inline-block">
      {word}
    </span>
  );
};

const HeroHeadline = ({ draw, middle, typed, play, onDone, className = "" }) => {
  const [stage, setStage] = useState("idle"); // idle | playing | fading

  useLayoutEffect(() => {
    if (!play) return undefined;
    setStage("playing");
    const fadeAt = headlineDuration(typed) + TIMING.hold;
    const fade = setTimeout(() => setStage("fading"), fadeAt);
    const done = setTimeout(() => {
      setStage("idle");
      onDone?.();
    }, fadeAt + 220);
    return () => {
      clearTimeout(fade);
      clearTimeout(done);
    };
  }, [play, typed, onDone]);

  const playing = stage !== "idle";

  return (
    <h1 data-hero-hide className={className}>
      <DrawnWord word={draw} playing={playing} fading={stage === "fading"} />{" "}
      <FadedWord word={middle} playing={playing} />{" "}
      <TypedWords words={typed} playing={playing} fading={stage === "fading"} />
    </h1>
  );
};

export default HeroHeadline;
