import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Boxer from "./Boxer";
import PlayerGlove from "./PlayerGlove";
import Ring from "./Ring";
import { PUNCHES, answersFor, countersFor, createFight, step } from "./rules";
import { useKeys, usePointer } from "./useControls";
import { FIGHTER, createView, updateView, worldTransform } from "./view";

const ANSWERS = {
  slipLeft: { key: "A", label: "Slip left", touch: "Swipe left" },
  slipRight: { key: "D", label: "Slip right", touch: "Swipe right" },
  blockLeft: { key: "Q", label: "Block left", touch: "Hold the left side" },
  blockRight: { key: "E", label: "Block right", touch: "Hold the right side" },
  elbows: { key: "S", label: "Elbows down", touch: "Swipe down and hold" },
};
const COACHED = 3; // his first few punches show you the answer
const MESSAGE_TIME = 1.5;
const SETTLE = 1.1; // how long the last pose holds before the result card

const nameOf = ({ punch, target }) => `${PUNCHES[punch].label}${target === "body" ? " to the body" : ""}`;

// Why a high guard didn't help.
const pastGuard = ({ punch, target }) =>
  target === "body" ? "went under your guard" : punch === "hook" ? "went round your guard" : "split your guard";

const Energy = ({ name, value, color, end }) => (
  <div className={`flex w-28 flex-col gap-2 md:w-52 md:gap-3 lg:w-72 ${end ? "items-end" : ""}`}>
    <p className="font-heading text-base leading-5 font-bold whitespace-nowrap md:text-[1.75rem] md:leading-8">{name}</p>
    <div
      role="meter"
      aria-label={`${name}, energy`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      className={`flex w-full gap-0.5 md:gap-[5px] ${end ? "flex-row-reverse" : ""}`}
    >
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className="h-2 flex-1 overflow-hidden rounded-[2px] bg-(--sp-rule) md:h-2.5 md:rounded-[3px]">
          <span
            className={`block h-full ${end ? "ml-auto" : ""}`}
            style={{ width: `${Math.max(0, Math.min(1, value / 10 - i)) * 100}%`, background: color }}
          />
        </span>
      ))}
    </div>
  </div>
);

export const Key = ({ children }) => (
  <kbd className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-(--sp-ground) font-mono text-lg font-semibold text-(--sp-ink) md:size-14 md:rounded-xl md:text-[1.75rem]">
    {children}
  </kbd>
);

const Prompt = ({ keyName, children, touch, faded }) => (
  <span className={`inline-flex items-center gap-3 ${faded ? "opacity-40" : ""}`}>
    {!touch && <Key>{keyName}</Key>}
    {children}
  </span>
);

const Prompts = ({ fight: f, coach, touch, message }) => {
  if (f.phase === "open" && f.opening.left > 0) {
    const { left, right } = countersFor(f.opening.by);
    // He slips the same fist twice, so fade the one you just used.
    const { last } = f.opening;
    return (
      <span className="flex gap-6 md:gap-12">
        <Prompt keyName="J" touch={touch} faded={last === "left"}>{left.label}</Prompt>
        <Prompt keyName="K" touch={touch} faded={last === "right"}>{right.label}</Prompt>
      </span>
    );
  }
  if (coach && !f.provoked && f.thrown <= COACHED && (f.phase === "tell" || f.phase === "throw")) {
    const answer = ANSWERS[answersFor(f.attack)[0]];
    return <Prompt keyName={answer.key} touch={touch}>{touch ? answer.touch : answer.label}</Prompt>;
  }
  return message;
};

// A plate behind the words, so a passing glove never hides them.
const Plate = ({ children }) => (
  <span className="rounded-xl bg-(--sp-canvas)/90 px-3 py-2 empty:hidden md:px-4">{children}</span>
);

const Fight = ({ mode, tell, coach, reduced, touch, onOver, onQuit }) => {
  const fight = useRef(null);
  fight.current ??= createFight({ mode, tell });
  const view = useRef(null);
  view.current ??= createView();
  const note = useRef({ text: "", left: 0 });
  const half = useRef({ w: 720, h: 450, hud: 176 });
  const hud = useRef(null);
  const stage = useRef(null);
  const resume = useRef(null);
  const over = useRef(onOver);
  over.current = onOver;
  const [paused, setPaused] = useState(false);
  const [, draw] = useState(0);

  // The ring fills the screen like a cover image. Work out how much of it shows.
  useLayoutEffect(() => {
    const measure = () => {
      const { width, height } = stage.current.getBoundingClientRect();
      const scale = Math.max(width / 1440, height / 900);
      half.current = { w: width / scale / 2, h: height / scale / 2, hud: hud.current.offsetHeight / scale };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (paused) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function loop(now) {
      const f = fight.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(f, dt);
      note.current.left -= dt;
      for (const e of f.events) {
        if (e.type === "hurt") {
          const answer = ANSWERS[answersFor(e.attack)[0]];
          note.current = {
            text: `${nameOf(e.attack)}${e.half ? ", half blocked" : e.tried === "highGuard" ? ` ${pastGuard(e.attack)}` : ""}. ${touch ? answer.touch : `${answer.label} with ${answer.key}`}.`,
            left: MESSAGE_TIME,
          };
        } else if (e.type === "early") {
          note.current = { text: "Too early. Make him miss first.", left: MESSAGE_TIME };
        } else if (e.type === "dodged") {
          note.current = { text: e.wild ? "He slipped it. Make him miss first." : "He slipped it. Switch fists.", left: MESSAGE_TIME };
        } else if (e.type === "land" && e.lucky) {
          note.current = { text: "Lucky shot. He won’t fall for it often.", left: MESSAGE_TIME };
        } else if (e.type === "guarded") {
          note.current = { text: "Caught on your guard. No opening.", left: MESSAGE_TIME };
        } else if (e.type === "around") {
          note.current = { text: "He’s going around your guard.", left: MESSAGE_TIME };
        } else if (e.type === "countering") {
          note.current = { text: "He saw that coming. Fast counter!", left: MESSAGE_TIME };
        } else if (e.type === "slipped" || e.type === "blocked") note.current.left = 0;
      }
      updateView(view.current, f, dt, { half: half.current, reduced });
      draw((n) => n + 1);
      if (f.result && f.t >= SETTLE) over.current(f);
      else frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [paused, reduced, touch]);

  const pause = () => {
    if (fight.current.result) return;
    fight.current.holds = [];
    setPaused(true);
  };
  useKeys(fight, !paused, pause);
  const pointer = usePointer(fight);

  useEffect(() => {
    if (!paused) return;
    resume.current?.focus();
    const onKey = (e) => e.code === "Escape" && !e.repeat && setPaused(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paused]);

  const f = fight.current;
  const v = view.current;
  const clock = Math.ceil(f.clock);

  return (
    <div className="absolute inset-0 select-none">
      <div ref={stage} {...(paused ? {} : pointer)} className="absolute inset-0 touch-none">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="size-full" aria-hidden="true">
          {v.drawn && (
            <>
              <g transform={worldTransform(v)}>
                <Ring pan={v.pan} shift={-v.camera.x * 0.35} />
                <g transform={`translate(${FIGHTER.x + v.at} ${FIGHTER.y}) scale(${FIGHTER.scale})`}>
                  <Boxer
                    pose={v.drawn}
                    ring={f.phase === "open" && !f.hurt ? f.opening.left / f.opening.total : 0}
                    impact={f.hurt?.hand}
                    chances={f.phase === "open" ? [f.opening.max - f.opening.used, f.opening.max] : null}
                    low={v.low}
                  />
                </g>
              </g>
              <PlayerGlove side="left" {...v.left} />
              <PlayerGlove side="right" {...v.right} />
              {v.shake > 0 && <rect x="-900" y="-900" width="3240" height="2700" fill="var(--sp-red)" opacity={v.shake * 0.2} />}
            </>
          )}
        </svg>
      </div>

      <div ref={hud} className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between px-5 pt-5 md:px-14 md:pt-[min(2.75rem,4dvh)]">
        <Energy name="You" value={f.me} color="var(--sp-blue)" />
        <div className="flex flex-col items-center">
          <p className="font-heading text-5xl leading-none font-bold tracking-[-0.02em] tabular-nums md:text-[5.5rem]" role="timer">
            0:{String(clock).padStart(2, "0")}
          </p>
          <button
            type="button"
            onClick={pause}
            className="pointer-events-auto min-h-11 px-4 text-sm text-(--sp-muted) hover:text-(--sp-ink) focus-visible:outline-2 focus-visible:outline-(--sp-ink)"
          >
            Pause
          </button>
        </div>
        <Energy name="The Amateur" value={f.him} color="var(--sp-red)" end />
      </div>

      <p
        className="pointer-events-none absolute inset-x-12 bottom-8 flex min-h-14 items-center justify-center text-center font-heading text-lg leading-6 font-bold text-(--sp-ground) md:inset-x-0 md:bottom-12 md:text-[2rem] md:leading-9"
      >
        <Plate>
          <Prompts fight={f} coach={coach} touch={touch} message={note.current.left > 0 ? note.current.text : null} />
        </Plate>
      </p>

      {paused && (
        <div role="dialog" aria-modal="true" aria-label="Paused" className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-(--sp-ground)/85">
          <h2 className="font-heading text-5xl font-bold">Paused</h2>
          <div className="flex gap-3">
            <button ref={resume} type="button" onClick={() => setPaused(false)} className="min-h-12 rounded-lg bg-(--sp-ink) px-5 font-semibold text-(--sp-ground) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--sp-ink)">
              Keep going
            </button>
            <button type="button" onClick={onQuit} className="min-h-12 rounded-lg border border-(--sp-rule) px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--sp-ink)">
              Leave the round
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Fight;
