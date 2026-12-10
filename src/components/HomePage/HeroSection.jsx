import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { BiLogoLinkedinSquare } from "react-icons/bi";
import { RxChevronRight } from "react-icons/rx";
import { pillBase, pillOutline, pillPrimary } from "../pill";
import { canRunLive, HeroCard, LiveLanyard, useLiveLanyard } from "./HeroLanyard.jsx";
import HeroHeadline, { headlineDuration } from "./HeroHeadline.jsx";

// Module-scoped, so it resets on every full page load.
let introPlayed = false;
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
// Longest the headline waits for the live badge before playing anyway.
const BADGE_WAIT = 1200;
// After the badge is ready: its 300ms fade-in, plus a beat for the drop.
const AFTER_BADGE = 450;

// On every full page load, the live badge drops in first, then the headline
// plays its draw-and-type intro (HeroHeadline), then the body and buttons
// rise in as one block. The markup is always visible by default (so
// prerendered HTML is complete); the pre-paint hide holds it until `start`.
// In-app returns to Home and prefers-reduced-motion stay fully static.
const useHeroIntro = (blockRef, typed, start) => {
  const skip = useRef(null);
  const started = useRef(false);
  const [play, setPlay] = useState(false);
  // True once the headline is at rest: intro finished, or skipped.
  const [settled, setSettled] = useState(false);
  const onDone = useCallback(() => setSettled(true), []);

  // Decided once on mount: a module flag resets on refresh but survives
  // client-side navigation, so returning to Home in-app stays still.
  useLayoutEffect(() => {
    if (skip.current !== null) return;
    skip.current =
      introPlayed || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    introPlayed = true;
    if (skip.current) {
      document.documentElement.classList.remove("hero-intro");
      setSettled(true);
    }
  }, []);

  useLayoutEffect(() => {
    if (skip.current !== false || !start || started.current) return;
    started.current = true;
    setPlay(true);
    // Body and buttons arrive as the typing finishes.
    blockRef.current?.animate(
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 380, delay: headlineDuration(typed) - 200, easing: EASE, fill: "backwards" },
    );
    // Animations now hold the start frame, so the pre-paint hide can go.
    document.documentElement.classList.remove("hero-intro");
  }, [blockRef, typed, start]);

  return { play, settled, onDone };
};

const Hero = ({ tagline, heading, description, buttons, cardHidden, start }) => {
  const blockRef = useRef(null);
  const { play, settled, onDone } = useHeroIntro(blockRef, heading.typed, start);

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-x-20">
      <div className="pointer-events-auto">
        <p className="label-mono mb-6 text-accent md:mb-8">{tagline}</p>
        <HeroHeadline
          draw={heading.draw}
          middle={heading.middle}
          typed={heading.typed}
          alt={heading.alt}
          play={play}
          onDone={onDone}
          interactive={settled}
          className="mb-8 text-[clamp(3rem,8vw,6.5rem)] font-normal leading-[0.95] tracking-[-0.04em] text-balance md:mb-10"
        />
        <div ref={blockRef} data-hero-hide>
          <p className="max-w-xl text-xl leading-relaxed text-pretty">{description}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3 md:mt-10">
            {buttons.map((button) => {
              const classes = `${pillBase} ${button.variant === "primary" ? pillPrimary : pillOutline}`;
              const content = (
                <>
                  {button.iconLeft}
                  {button.title}
                  {button.iconRight}
                </>
              );
              return button.url ? (
                <Link key={button.title} to={button.url} className={classes}>
                  {content}
                </Link>
              ) : (
                <a
                  key={button.title}
                  href={button.href}
                  target="_blank"
                  rel="noreferrer"
                  className={classes}
                >
                  {content}
                </a>
              );
            })}
          </div>
        </div>
      </div>
      <HeroCard hidden={cardHidden} />
    </div>
  );
};

const HeroSection = (props) => {
  const feature = {
    ...HeroSectionDefaults,
    ...props,
  };

  const live = useLiveLanyard();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // The headline starts once the badge is in. Without a live badge it starts
  // right away; a slow three.js chunk gets BADGE_WAIT before the text goes
  // ahead without it.
  const [start, setStart] = useState(false);
  const onReady = useCallback(() => {
    setReady(true);
    setTimeout(() => setStart(true), AFTER_BADGE);
  }, []);
  const onFail = useCallback(() => {
    setFailed(true);
    setStart(true);
  }, []);
  useEffect(() => {
    if (!canRunLive()) {
      setStart(true);
      return undefined;
    }
    const timer = setTimeout(() => setStart(true), BADGE_WAIT);
    return () => clearTimeout(timer);
  }, []);
  const showLive = live && ready;

  // The text column sits above the live badge (pointer-events-auto) and the
  // rest of the container lets pointer events through to the canvas.
  return (
    <section className="relative overflow-hidden px-[5%] py-16 md:py-24 lg:py-28">
      {live && !failed && <LiveLanyard visible={showLive} onReady={onReady} onFail={onFail} />}
      <div className="page-container pointer-events-none relative">
        <Hero {...feature} cardHidden={live && !failed} start={start} />
      </div>
    </section>
  );
};

export const HeroSectionDefaults = {
  tagline: "Eric Tan · Design Engineer · Singapore",
  heading: { draw: "Design", middle: "to", typed: "pull request.", alt: "working code." },
  description:
    "I design products in Paper or Figma, then build them through to the PR. These days that's at Zenko.gg.",
  buttons: [
    {
      title: "See my work",
      url: "/work",
      variant: "primary",
      iconRight: <RxChevronRight className="size-4" />,
    },
    {
      title: "LinkedIn",
      href: "https://www.linkedin.com/in/ericistan",
      variant: "secondary",
      iconLeft: <BiLogoLinkedinSquare className="size-4" />,
    },
  ],
};

export default HeroSection;
