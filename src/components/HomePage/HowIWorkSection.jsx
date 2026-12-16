import { useEffect, useRef } from "react";
import {
  BranchIcon,
  CompassIcon,
  GridIcon,
  MagnifierIcon,
} from "./HowIWorkIcons";

export const HowIWorkSectionDefaults = {
  heading: "How I work.",
  subheading: "I try new tools early and keep what helps me ship.",
  steps: [
    {
      title: "Explore",
      Icon: CompassIcon,
      description:
        "Before I design anything, I ask if it should exist, who it's for, and what problem it solves. I want to understand the business, the people it serves, their culture and what they want to be.",
    },
    {
      title: "Systemise",
      Icon: GridIcon,
      description:
        "I frame the problem with the team and map the edge cases, features and tech stack it calls for. Then I build each component in Storybook and prototype every state.",
    },
    {
      title: "Build",
      Icon: BranchIcon,
      description:
        "I build with Claude Code and other models, with T3 Code as the orchestrator. A bigger model plans, smaller models write the code, and I review the changes with tests before a PR goes up.",
    },
    {
      title: "Check",
      Icon: MagnifierIcon,
      description:
        "Before anything ships, agents run review skills on it. Mostly Emil Kowalski's design skills, which help me with UI animation, responsive layouts, accessibility and prototyping.",
    },
  ],
};

// Touch has no hover, so the card nearest the viewport middle plays its
// sequence instead, marked data-active. A tap plays the tapped card, and a
// second tap replays it. Only one card is active at a time.
//
// The media queries are only a first guess at the input: Samsung Internet
// reports hover on phones. The input actually used settles it, so a touch
// switches to touch mode and a mouse move switches back.
const TOUCH_QUERY = "(hover: none), (pointer: coarse)";
const MOTION_QUERY = "(prefers-reduced-motion: no-preference)";

const useActiveStepOnTouch = (listRef) => {
  const tapRef = useRef(() => {});

  useEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const motion = window.matchMedia(MOTION_QUERY);
    let touch = window.matchMedia(TOUCH_QUERY).matches;

    let observer;
    // Only the card this hook marked, so a mouse-set attribute is left alone.
    let active = null;
    const setActive = (el) => {
      if (el === active) return;
      active?.removeAttribute("data-active");
      active = el;
      active?.setAttribute("data-active", "true");
    };

    tapRef.current = (el) => {
      if (!touch || !motion.matches) return;
      if (el === active) {
        // Drop the attribute and force a style pass so the sequence restarts.
        setActive(null);
        void el.offsetWidth;
      }
      setActive(el);
    };

    const start = () => {
      const inBand = new Set();
      // Of the cards in the centre band, the one whose centre is closest to
      // the middle wins. Ties go to the earlier card.
      const update = () => {
        const middle = window.innerHeight / 2;
        let best = null;
        let bestDistance = Infinity;
        for (const el of list.children) {
          if (!inBand.has(el)) continue;
          const rect = el.getBoundingClientRect();
          const distance = Math.abs(rect.top + rect.height / 2 - middle);
          if (distance < bestDistance) {
            best = el;
            bestDistance = distance;
          }
        }
        setActive(best);
      };

      // The first callback reports every card. If the touch that started touch
      // mode was a tap on a card, that card keeps it.
      let first = true;
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) inBand.add(entry.target);
            else inBand.delete(entry.target);
          }
          if (!(first && active)) update();
          first = false;
        },
        { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
      );
      for (const el of list.children) observer.observe(el);
    };

    const sync = () => {
      observer?.disconnect();
      observer = undefined;
      setActive(null);
      if (touch && motion.matches) start();
    };

    const onPointer = (e) => {
      const isTouch = e.pointerType === "touch";
      if (e.pointerType === "pen" || isTouch === touch) return;
      touch = isTouch;
      sync();
    };

    sync();
    motion.addEventListener("change", sync);
    // Capture, so it runs before the card's own tap handler.
    window.addEventListener("pointerdown", onPointer, {
      capture: true,
      passive: true,
    });
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      motion.removeEventListener("change", sync);
      window.removeEventListener("pointerdown", onPointer, { capture: true });
      window.removeEventListener("pointermove", onPointer);
      observer?.disconnect();
      setActive(null);
      tapRef.current = () => {};
    };
  }, [listRef]);

  return (e) => tapRef.current(e.currentTarget);
};

// Mouse and pen hover mark the card the same way. Touch pointers are ignored
// here, the observer and tap handler above handle them.
const hoverProps = {
  onPointerEnter: (e) => {
    if (e.pointerType !== "touch")
      e.currentTarget.setAttribute("data-active", "true");
  },
  onPointerLeave: (e) => {
    if (e.pointerType !== "touch")
      e.currentTarget.removeAttribute("data-active");
  },
};

const HowIWorkSection = (props) => {
  const { heading, subheading, steps } = {
    ...HowIWorkSectionDefaults,
    ...props,
  };

  const listRef = useRef(null);
  const onTap = useActiveStepOnTouch(listRef);

  return (
    <section className="px-[5%] py-20 md:py-28 lg:py-32">
      <div className="page-container">
        <h2 className="mb-10 max-w-[820px] text-4xl font-normal leading-[1.08] tracking-[-0.035em] md:mb-12 md:text-[48px] md:leading-[52px]">
          {heading} <span className="heading-muted">{subheading}</span>
        </h2>
        <ol ref={listRef} className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {steps.map((step) => (
            <li
              key={step.title}
              {...hoverProps}
              onClick={onTap}
              className="how-step border border-rule p-6 transition-colors duration-200 data-[active]:border-mint"
            >
              <step.Icon />
              <h3 className="mb-4 mt-5 text-[22px] font-normal leading-[1.2] tracking-[-0.01em]">
                {step.title}
              </h3>
              <p className="whitespace-pre-line text-accent">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default HowIWorkSection;
