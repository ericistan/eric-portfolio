import { Fragment, useCallback, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { BiLogoLinkedinSquare } from "react-icons/bi";
import { RxChevronRight } from "react-icons/rx";
import { pillBase, pillOutline, pillPrimary } from "../pill";
import { HeroCard, LiveLanyard, useLiveLanyard } from "./HeroLanyard.jsx";

const INTRO_KEY = "hero-intro-played";
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

// On the first visit of a session only, heading words rise and fade in with a
// short stagger, then the body and buttons arrive as one block (~500ms total).
// The markup is always visible by default (so prerendered HTML is complete);
// the animation is layered on with WAAPI before paint. Repeat visits and
// prefers-reduced-motion stay fully static.
const useHeroIntro = (headingRef, blockRef) => {
  const started = useRef(false);

  useLayoutEffect(() => {
    if (started.current) return;
    started.current = true;

    let alreadyPlayed = false;
    try {
      alreadyPlayed = sessionStorage.getItem(INTRO_KEY) === "1";
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // Storage unavailable (private mode); the intro just replays.
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    if (alreadyPlayed || reduced) {
      root.classList.remove("hero-intro");
      return;
    }

    const rise = (el, delay, duration) =>
      el.animate(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration, delay, easing: EASE, fill: "backwards" },
      );

    const words = headingRef.current?.querySelectorAll("[data-word]") ?? [];
    words.forEach((word, i) => rise(word, i * 40, 300));
    if (blockRef.current) rise(blockRef.current, 120, 380);
    // Animations now hold the start frame, so the pre-paint hide can go.
    root.classList.remove("hero-intro");
  }, [headingRef, blockRef]);
};

const Hero = ({ tagline, heading, description, buttons, cardHidden }) => {
  const headingRef = useRef(null);
  const blockRef = useRef(null);
  useHeroIntro(headingRef, blockRef);

  const words = heading.split(" ");

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-x-20">
      <div className="pointer-events-auto">
        <p className="label-mono mb-6 text-accent md:mb-8">{tagline}</p>
        <h1
          ref={headingRef}
          className="mb-8 text-[clamp(3.5rem,10vw,8rem)] font-normal leading-[0.875] tracking-[-0.04em] text-balance md:mb-10"
        >
          {words.map((word, i) => (
            <Fragment key={i}>
              <span data-word data-hero-hide className="inline-block">
                {word}
              </span>
              {i < words.length - 1 && " "}
            </Fragment>
          ))}
        </h1>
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
  const onReady = useCallback(() => setReady(true), []);
  const showLive = live && ready;

  // The text column sits above the live badge (pointer-events-auto) and the
  // rest of the container lets pointer events through to the canvas.
  return (
    <section className="relative overflow-hidden px-[5%] py-16 md:py-24 lg:py-28">
      {live && <LiveLanyard visible={showLive} onReady={onReady} />}
      <div className="page-container pointer-events-none relative">
        <Hero {...feature} cardHidden={showLive} />
      </div>
    </section>
  );
};

export const HeroSectionDefaults = {
  tagline: "Design Engineer · Singapore",
  heading: "Eric Tan",
  description:
    "I design products and keep going after the handoff, all the way to the pull request. These days that's at Zenko.gg.",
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
