import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { isTouch, onTouchChange } from "../../lib/pointerMode";
import StrokeText from "../StrokeText.jsx";
import TextType from "../TextType.jsx";
import TechText from "../TechText.jsx";
import DecryptedText from "../DecryptedText.jsx";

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

// After the intro, "Design" is shown the way a design tool would: one letter
// (the D at rest, the one under the cursor on hover) is its dashed outline, framed and
// labelled with its size (React Bits TechText). The font guide lines are off:
// they run across the neighbouring words and their labels get clipped. Motion
// allowed only, and `?tech=off` turns it off to compare. With a mouse it
// follows the cursor ("hover"); on touch it follows taps ("tap"). Touch is
// detected from the input used (lib/pointerMode), since Samsung Internet
// claims hover on phones.
const MOTION_QUERY = "(prefers-reduced-motion: no-preference)";

// false | "hover" | "tap"
const useTechHover = (enabled) => {
  const [mode, setMode] = useState(false);
  useLayoutEffect(() => {
    if (!enabled) return undefined;
    if (new URLSearchParams(window.location.search).get("tech") === "off") return undefined;
    const motion = window.matchMedia(MOTION_QUERY);
    const update = () => setMode(!motion.matches ? false : isTouch() ? "tap" : "hover");
    update();
    motion.addEventListener("change", update);
    const unsubscribe = onTouchChange(update);
    return () => {
      motion.removeEventListener("change", update);
      unsubscribe();
    };
  }, [enabled]);
  return mode;
};

// Extra px of box (width, height) for the frame label above a letter.
const LABEL_ROOM = { x: 80, y: 48 };

// TechText draws its own wordmark on a canvas and places it inside its box:
// ink starts 5% in from the left, and the ink is centred vertically. This
// sizes and offsets that box so the canvas glyphs land exactly on the real
// word (same font, size and tracking, pen origin and baseline matched).
const useTechBox = (wrapperRef, markerRef, word, active) => {
  const [box, setBox] = useState(null);
  useLayoutEffect(() => {
    if (!active) return undefined;
    const wrapper = wrapperRef.current;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!wrapper || !ctx) return undefined;
    const measure = () => {
      const style = getComputedStyle(wrapper);
      const size = parseFloat(style.fontSize);
      const spacing = (parseFloat(style.letterSpacing) || 0) / size;
      ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
      if ("letterSpacing" in ctx) ctx.letterSpacing = `${spacing * size}px`;
      const m = ctx.measureText(word);
      const inkWidth = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const inkHeight = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      // Headroom: TechText shrinks the word if it fills more than 90% of the
      // width or 66% of the height. The frame labels (10px mono, about 70px
      // wide, above the frame) need fixed room too, or they clip on phones.
      const width = Math.ceil(inkWidth / 0.86) + LABEL_ROOM.x;
      const height = Math.max(Math.ceil(inkHeight / 0.56), Math.ceil(inkHeight) + LABEL_ROOM.y);
      const baseline = markerRef.current.offsetTop;
      setBox({
        size,
        spacing,
        weight: Number(style.fontWeight) || 400,
        // Canvas pen origin is margin + actualBoundingBoxLeft; the DOM word's
        // pen origin is the wrapper's left edge.
        left: -(width * 0.05 + m.actualBoundingBoxLeft),
        top: baseline - ((height - inkHeight) / 2 + m.actualBoundingBoxAscent),
        width,
        height,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrapper);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [wrapperRef, markerRef, word, active]);
  return box;
};

// Where TechText's frame rests when nobody is hovering: the first letter.
// TechText has no option for that, so a synthetic pointermove parks its
// pointer on a letter's centre (measured from the real text) on mount and
// again whenever the real cursor leaves. Given a clientX, it picks the letter
// nearest to it instead, which is how a tap moves the frame on touch. Given
// { letter: i }, it picks that letter, which is how the touch demo steps.
// Returns the index of the letter it parked on.
const usePark = (overlayRef, letterRef, active) =>
  useCallback(
    (pick) => {
      const target = overlayRef.current?.querySelector('[role="img"]');
      const text = letterRef.current?.firstChild;
      if (!active || !target || !text) return undefined;
      const range = document.createRange();
      const centre = (i) => {
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const r = range.getBoundingClientRect();
        return { index: i, x: r.left + r.width / 2, y: r.top + r.height / 2 };
      };
      let best = centre(0);
      if (typeof pick === "object") {
        best = centre(pick.letter % text.length);
      } else if (pick !== undefined) {
        for (let i = 1; i < text.length; i++) {
          const c = centre(i);
          if (Math.abs(c.x - pick) < Math.abs(best.x - pick)) best = c;
        }
      }
      target.dispatchEvent(new PointerEvent("pointermove", { clientX: best.x, clientY: best.y }));
      return best.index;
    },
    [overlayRef, letterRef, active],
  );

const TechWord = ({ word, box, stage, mode, park, overlayRef, onTap }) => {
  // Touch fires pointerleave after every tap, which TechText treats as the
  // pointer going away. The frame stays on the last tapped letter instead.
  const tapX = useRef(undefined);
  const touch = mode === "tap";
  return (
    <span
      ref={overlayRef}
      aria-hidden="true"
      className={`absolute ${stage === "hidden" ? "pointer-events-none opacity-0" : "opacity-100"}`}
      style={{
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
        // Chrome applies the h1's CSS letter-spacing to canvas text as well,
        // which doubles TechText's own tracking and crushes its 10px labels.
        letterSpacing: "normal",
        transition: stage === "covering" ? FADE : undefined,
      }}
      // pointerup, not down: a vertical scroll that starts here is cancelled
      // and should not move the frame.
      onPointerUp={
        touch
          ? (e) => {
              tapX.current = e.clientX;
              onTap(park(e.clientX));
            }
          : undefined
      }
      // After TechText's own pointerleave has run.
      onPointerLeave={() => setTimeout(() => park(touch ? tapX.current : undefined), 0)}
    >
      <TechText
        text={word}
        fontWeight={box.weight}
        fontSize={box.size}
        letterSpacing={box.spacing}
        align="left"
        color={INK}
        accentColor={MINT}
        reveal="letter"
        lineStyle="dashed"
        selection
        labels
        guides={false}
        specks={0}
        draggable={false}
        clickKick={false}
        sweep={false}
      />
    </span>
  );
};

const DrawnWord = ({ word, playing, fading, interactive, demoStep, onUserTap }) => {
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

  // The canvas copy mounts (hidden) during the intro, so it has painted by the
  // time it is needed.
  const tech = useTechHover(interactive || playing);
  const techBox = useTechBox(wrapperRef, markerRef, word, tech);
  const techRef = useRef(null);
  const letterRef = useRef(null);
  const live = tech && Boolean(techBox);
  const park = usePark(techRef, letterRef, live);

  // The canvas then replaces the real text (kept in place, transparent, for
  // layout and screen readers). Canvas and DOM glyphs differ by sub-pixels,
  // so they never swap instantly. After the intro, the canvas sits under the
  // fading stroke and takes over in that one cross-fade. Without the intro,
  // it fades in over the real text, which goes transparent once it is covered.
  // "hidden" | "covering" | "swapped"
  const [techStage, setTechStage] = useState("hidden");
  const introRan = useRef(false);
  // Layout effect, so the swap lands in the same frame the stroke starts fading.
  useLayoutEffect(() => {
    if (playing) introRan.current = true;
    if (!live) {
      setTechStage("hidden");
      return undefined;
    }
    if (playing && !fading) return undefined;
    if (introRan.current) {
      park();
      setTechStage("swapped");
      return undefined;
    }
    const cover = setTimeout(() => {
      park();
      setTechStage("covering");
    }, 200);
    const swap = setTimeout(() => setTechStage("swapped"), 420);
    return () => {
      clearTimeout(cover);
      clearTimeout(swap);
    };
  }, [live, playing, fading, park]);

  // Touch demo: each step moves the frame to the next letter, carrying on
  // from wherever a tap last left it.
  const letter = useRef(0);
  useEffect(() => {
    if (!demoStep || techStage !== "swapped") return;
    const parked = park({ letter: letter.current + 1 });
    if (parked !== undefined) letter.current = parked;
    // Only a new step moves it, not a stage or park change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoStep]);

  const realClass =
    playing && (!fading || techStage === "swapped")
      ? "invisible"
      : techStage === "swapped"
        ? "text-transparent"
        : undefined;

  return (
    <span ref={wrapperRef} className="relative inline-block">
      <span ref={letterRef} className={realClass}>
        {word}
      </span>
      <span ref={markerRef} className="inline-block h-0 w-0" />
      {live && (
        <TechWord
          word={word}
          box={techBox}
          stage={techStage}
          mode={tech}
          park={park}
          overlayRef={techRef}
          onTap={(index) => {
            if (index !== undefined) letter.current = index;
            onUserTap();
          }}
        />
      )}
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

// After the intro, hovering "pull request." decrypts it into an alternate
// line (React Bits DecryptedText), and leaving decrypts it back. On touch,
// each tap toggles between the two. The real
// words stay in place, transparent, so the line keeps its width and screen
// readers always get the original. Same gate as the Tech Text on "Design".
const SCRAMBLE = "abcdefghijklmnopqrstuvwxyz";

const TypedWords = ({ words, alt, playing, fading, interactive, demoStep, onUserTap }) => {
  const mode = useTechHover(interactive && !playing);
  const decrypt = Boolean(mode && alt);
  const [showAlt, setShowAlt] = useState(false);
  // Each hover in or out remounts the decrypt, which starts scrambled.
  const [turn, setTurn] = useState(0);
  const flip = (next) => {
    setShowAlt(next);
    setTurn((t) => t + 1);
  };
  // Touch demo: each step toggles the line.
  useEffect(() => {
    if (!demoStep || !decrypt) return;
    setShowAlt((shown) => !shown);
    setTurn((t) => t + 1);
    // Only a new step toggles it, not decrypt switching on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoStep]);
  const decrypting = decrypt && turn > 0;
  const realClass = playing && !fading ? "invisible" : decrypting ? "text-transparent" : undefined;

  return (
    <span
      className="relative inline-block whitespace-nowrap"
      onPointerEnter={decrypt && mode === "hover" ? () => flip(true) : undefined}
      onPointerLeave={decrypt && mode === "hover" ? () => flip(false) : undefined}
      onClick={
        decrypt && mode === "tap"
          ? () => {
              flip(!showAlt);
              onUserTap();
            }
          : undefined
      }
      style={decrypt && mode === "tap" ? { WebkitTapHighlightColor: "transparent" } : undefined}
    >
      <span className={realClass}>{words}</span>
      {decrypting && (
        <span aria-hidden="true" className="absolute left-0 top-0 w-max">
          <DecryptedText
            key={turn}
            text={showAlt ? alt : words}
            animateOn="view"
            sequential
            revealDirection="start"
            // In: about 500ms across the line. Back out: a little quicker.
            speed={showAlt ? 40 : 30}
            characters={SCRAMBLE}
            scrambleColor={MINT}
          />
        </span>
      )}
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
};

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

// On touch nobody knows the words can be tapped, so after the intro the
// headline demonstrates itself: every DEMO.step ms one word changes, taking
// turns, so only one thing moves at a time. Odd steps move the frame on
// "Design" to the next letter, even steps toggle "pull request." and
// "working code.". A tap pauses it for DEMO.pause ms so it doesn't fight the
// person, and it stops while the headline is off screen or the tab hidden.
const DEMO = { step: 2500, pause: 8000 };

const useTouchDemo = (headlineRef, enabled) => {
  const [count, setCount] = useState(0);
  const pausedUntil = useRef(0);
  useEffect(() => {
    const el = headlineRef.current;
    if (!enabled || !el) return undefined;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(el);
    const timer = setInterval(() => {
      if (!visible || document.hidden || Date.now() < pausedUntil.current) return;
      setCount((c) => c + 1);
    }, DEMO.step);
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [headlineRef, enabled]);
  const pause = useCallback(() => {
    pausedUntil.current = Date.now() + DEMO.pause;
  }, []);
  return { count, pause };
};

const HeroHeadline = ({ draw, middle, typed, alt, play, onDone, interactive = false, className = "" }) => {
  const [stage, setStage] = useState("idle"); // idle | playing | fading
  const headlineRef = useRef(null);
  const touch = useTechHover(interactive) === "tap";
  const demo = useTouchDemo(headlineRef, interactive && touch);
  // Each word gets its own step counter, so it only reacts on its turn.
  const drawStep = Math.ceil(demo.count / 2);
  const typedStep = Math.floor(demo.count / 2);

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
    <h1 ref={headlineRef} data-hero-hide className={className}>
      <DrawnWord
        word={draw}
        playing={playing}
        fading={stage === "fading"}
        interactive={interactive}
        demoStep={drawStep}
        onUserTap={demo.pause}
      />{" "}
      <FadedWord word={middle} playing={playing} />{" "}
      <TypedWords
        words={typed}
        alt={alt}
        playing={playing}
        fading={stage === "fading"}
        interactive={interactive}
        demoStep={typedStep}
        onUserTap={demo.pause}
      />
    </h1>
  );
};

export default HeroHeadline;
