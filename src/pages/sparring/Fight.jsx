import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Boxer from "./Boxer";
import { cameraFor } from "./hallLens";
import PlayerGlove, { GloveShape } from "./PlayerGlove";
import Ring from "./Ring";
import { rigMatrix } from "./riveHall";
import RiveStage from "./RiveStage";
import { PUNCHES, answersFor, countersFor, createFight, step } from "./rules";
import SoundToggle from "./SoundToggle";
import { useKeys, usePointer } from "./useControls";
import { BOARD, FIGHTER, createView, stampSpot, updateView, worldTransform } from "./view";

const ANSWERS = {
  slipLeft: { key: "A", label: "Slip left", touch: "Swipe left" },
  slipRight: { key: "D", label: "Slip right", touch: "Swipe right" },
  blockLeft: { key: "Q", label: "Block left", touch: "Hold the left side" },
  blockRight: { key: "E", label: "Block right", touch: "Hold the right side" },
  elbows: { key: "S", label: "Elbows down", touch: "Swipe down and hold" },
};
const COACHED = 3; // his first few punches show you the answer
const MESSAGE_TIME = 1.5;
const STAMP_TIME = 0.55;
const SETTLE = 1.1; // how long the last pose holds before you go back to your corner
const RIVE_GLOVES = true; // false puts the SVG gloves back as the default

// Walking out for a round, in seconds from Go again. The rules wait for all of
// it: the camera leaves your stool, the card comes and goes with the bell, he
// puts his hands up, and only then does the clock start.
const INTRO = { length: 1.2, travel: 0.7, card: 0.15, stance: 0.9 };
// The round card, on the intro's own clock so it lands with the bell even when
// loading the hall stalls the page: in on a fast ease-out, held, out quicker.
const CARD = { land: 0.24, leave: 0.62, gone: 0.8 };
const cardLook = (t, reduced) => {
  if (t <= 0 || t >= CARD.gone) return { opacity: 0 };
  if (reduced) return { opacity: 1 };
  if (t < CARD.land) {
    const k = 1 - (1 - t / CARD.land) ** 4;
    return { opacity: k, translate: `${-64 * (1 - k)}px 0`, rotate: `${-3 + k}deg` };
  }
  if (t < CARD.leave) return { rotate: "-2deg" };
  const k = ((t - CARD.leave) / (CARD.gone - CARD.leave)) ** 2;
  return { opacity: 1 - k, translate: `${48 * k}px 0`, rotate: `${-2 + k}deg` };
};
// Back to your stool after the bell. The result shows before the camera lands.
const CORNER = { travel: 0.8, show: 0.55 };
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const startScene = (corner) => ({ intro: INTRO.length, corner, card: corner > 0 ? INTRO.card : 0.05, rang: false, told: false, hurry: false });

const nameOf = ({ punch, target }) => `${PUNCHES[punch].label}${target === "body" ? " to the body" : ""}`;

// Each verdict lands as a stamp. Lamp for your defences, ink for neutral, gold
// only for punches that land on him, red for mistakes and punches you take.
const STAMPS = {
  slipped: () => ["Slipped", "lamp"],
  blocked: () => ["Blocked", "lamp"],
  guarded: () => ["Guarded", "ink"],
  hurt: (e) => [e.half ? "Half blocked" : "Hit", "red"],
  early: () => ["Too early", "red"],
  dodged: () => ["He slipped it", "red"],
  land: (e) => [e.lucky ? "Lucky shot" : "Clean hit", "gold"],
  countering: () => ["Fast counter", "red"],
};
const TONES = {
  lamp: "text-(--sp-lamp) border-(--sp-lamp)",
  ink: "text-(--sp-ink) border-(--sp-ink)",
  gold: "text-(--sp-gold) border-(--sp-gold)",
  red: "text-(--sp-red) border-(--sp-red)",
};

// Why a high guard didn't help.
const pastGuard = ({ punch, target }) =>
  target === "body" ? "went under your guard" : punch === "hook" ? "went round your guard" : "split your guard";

// Athletic tape with torn ends, for the names in the hall.
export const TORN =
  "polygon(0 0, 100% 0, calc(100% - 4px) 18%, 100% 34%, calc(100% - 5px) 52%, 100% 68%, calc(100% - 3px) 84%, 100% 100%, 0 100%, 5px 82%, 0 66%, 3px 50%, 0 34%, 5px 16%)";

const Tape = ({ name, value, color, end, tilt }) => (
  <div className={`flex w-30 flex-col gap-2 md:w-60 md:gap-3 lg:w-72 ${end ? "items-end" : "items-start"}`}>
    <p
      className="bg-[#EFE8DC] px-3 py-0.5 font-heading text-base leading-6 font-bold whitespace-nowrap text-(--sp-ground) uppercase shadow-[0_2px_0_rgb(0_0_0/0.35)] md:px-5 md:py-1 md:text-[1.75rem] md:leading-8"
      style={{ clipPath: TORN, rotate: tilt }}
    >
      {name}
    </p>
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

// You going down: your eyes shut, then half open on the canvas.
const blinkAt = (t) => (t < 0.1 ? t / 0.1 : t < 0.35 ? 1 : 1 - 0.5 * Math.min(1, (t - 0.35) / 0.3));

// Streaks at the edge his punch whips past while you slip.
const Rush = ({ amount, side, half }) => {
  const edge = 720 + side * half.w;
  return (
    <g stroke="var(--sp-ink)" strokeWidth="5" strokeLinecap="round" opacity={amount * 0.7}>
      {[[200, 150], [290, 230], [390, 120], [500, 200], [600, 140]].map(([y, length]) => {
        const from = edge - side * (24 + (1 - amount) * 40);
        return <path key={y} d={`M${from} ${y} H${from - side * length * amount}`} />;
      })}
    </g>
  );
};

// round: the round number; a new one starts the next round in the same hall.
// sound: the game's sound (sound.js). children: the corner, once the round is over.
const Fight = ({ round, mode, tell, coach, reduced, touch, sound, off, onSound, onOver, onQuit, children }) => {
  const fight = useRef(null);
  fight.current ??= createFight({ mode, tell });
  const view = useRef(null);
  view.current ??= createView("taunt");
  const note = useRef({ text: "", left: 0 });
  const stamp = useRef({ id: 0, left: 0 });
  const scene = useRef(null);
  scene.current ??= startScene(0);
  const [intro, setIntro] = useState(true);
  // Go again: a fresh fight, walking out from the stool you are sitting on.
  const [begun, setBegun] = useState(round);
  if (begun !== round) {
    setBegun(round);
    setIntro(true);
    fight.current = createFight({ mode, tell });
    view.current = createView("taunt");
    note.current = { text: "", left: 0 };
    scene.current = startScene(scene.current.corner);
  }
  const half = useRef({ w: 720, h: 450, scale: 1 });
  const stage = useRef(null);
  const resume = useRef(null);
  const over = useRef(onOver);
  over.current = onOver;
  const [paused, setPaused] = useState(false);
  const [, draw] = useState(0);
  // Where the DOM round card sits, for its Rive art (riveCard.js). Read after each render, a frame behind.
  const cardEl = useRef(null);
  const cardBox = useRef(null);
  // The Rive fighter unless ?fighter=svg. The SVG one shows until the Rive stage has drawn, and if it fails.
  const [rive, setRive] = useState(false);
  const [riveDrawn, setRiveDrawn] = useState(false);
  useEffect(() => setRive(new URLSearchParams(window.location.search).get("fighter") !== "svg"), []);
  // The Rive hall unless ?ring=svg. It shares the canvas with the Rive fighter,
  // so an SVG fighter keeps the SVG hall. The SVG hall shows until Rive has drawn, and if it fails.
  const [riveHall, setRiveHall] = useState(false);
  const [hallDrawn, setHallDrawn] = useState(false);
  useEffect(() => setRiveHall(new URLSearchParams(window.location.search).get("ring") !== "svg"), []);
  // The lens (vignette, grade, grain) is Rive's once the stage draws; CSS until then.
  const [lensDrawn, setLensDrawn] = useState(false);
  const marks = useId();
  // Your gloves in Rive (RIVE_GLOVES, or ?gloves=rive) unless ?gloves=svg. The SVG ones show until Rive has drawn, and if it fails.
  const [riveGloves, setRiveGloves] = useState(false);
  const [glovesDrawn, setGlovesDrawn] = useState(false);
  useEffect(() => {
    const forced = new URLSearchParams(window.location.search).get("gloves");
    setRiveGloves(forced === "rive" || (forced !== "svg" && RIVE_GLOVES));
  }, []);

  // The ring fills the screen like a cover image. Work out how much of it shows.
  useLayoutEffect(() => {
    const measure = () => {
      const { width, height } = stage.current.getBoundingClientRect();
      const scale = Math.max(width / 1440, height / 900);
      half.current = { w: width / scale / 2, h: height / scale / 2, scale };
    };
    measure();
    const observer = new ResizeObserver(() => {
      measure();
      draw((n) => n + 1);
    });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (paused) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function loop(now) {
      const f = fight.current;
      const sc = scene.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (sc.intro > 0) {
        if (sc.hurry) sc.intro = 0;
        else sc.intro -= dt;
        const t = INTRO.length - sc.intro;
        if (!sc.rang && (t >= sc.card + CARD.land || sc.intro <= 0)) {
          sc.rang = true;
          sound.bell(false);
        }
        sc.corner = reduced || sc.intro <= 0 ? 0 : Math.max(0, sc.corner - dt / INTRO.travel);
        updateView(view.current, f, dt, { half: half.current, reduced, intro: t < INTRO.stance && sc.intro > 0 });
        sound.frame(f, dt, { intro: true });
        if (sc.intro <= 0) {
          sc.hurry = false;
          setIntro(false);
        }
        draw((n) => n + 1);
        frame = requestAnimationFrame(loop);
        return;
      }

      step(f, dt);
      note.current.left -= dt;
      stamp.current.left -= dt;
      const say = (text) => (note.current = { text, left: MESSAGE_TIME });
      for (const e of f.events) {
        if (e.type === "hurt") {
          const answer = ANSWERS[answersFor(e.attack)[0]];
          say(`${nameOf(e.attack)}${e.tried === "highGuard" && !e.half ? ` ${pastGuard(e.attack)}` : ""}. ${touch ? answer.touch : `${answer.label} with ${answer.key}`}.`);
        } else if (e.type === "early") say("Make him miss first.");
        else if (e.type === "dodged") say(e.wild ? "Make him miss first." : "Switch fists.");
        else if (e.type === "land" && e.lucky) say("He won’t fall for it often.");
        else if (e.type === "guarded") say("No opening.");
        else if (e.type === "around") say("He’s going around your guard.");
        else if (e.type === "countering") say("He saw that coming.");
        else if (e.type === "slipped" || e.type === "blocked") note.current.left = 0;
        if (STAMPS[e.type]) {
          const [text, tone] = STAMPS[e.type](e);
          const lean = f.slip?.kind ?? f.opening?.by;
          stamp.current = { id: stamp.current.id + 1, text, tone, side: lean === "slipLeft" ? -1 : 1, left: STAMP_TIME };
        }
      }
      updateView(view.current, f, dt, { half: half.current, reduced });
      sound.frame(f, dt, { corner: sc.corner > 0 });
      if (f.result && f.t >= SETTLE) {
        sc.corner = reduced || sc.hurry ? 1 : Math.min(1, sc.corner + dt / CORNER.travel);
        if (!sc.told && sc.corner >= CORNER.show) {
          sc.told = true;
          over.current(f);
        }
      }
      draw((n) => n + 1);
      if (sc.corner < 1) frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [paused, reduced, touch, round, sound]);

  // Any key or tap hurries the walk out, or the walk back to your stool.
  useEffect(() => {
    const hurry = (e) => {
      if (e.repeat) return;
      const f = fight.current;
      if (scene.current.intro > 0 || (f.result && f.t >= SETTLE)) scene.current.hurry = true;
    };
    window.addEventListener("keydown", hurry);
    window.addEventListener("pointerdown", hurry);
    return () => {
      window.removeEventListener("keydown", hurry);
      window.removeEventListener("pointerdown", hurry);
    };
  }, []);

  useEffect(() => {
    if (import.meta.env.DEV) window.__fight = fight;
  }, []);
  useEffect(() => sound.hold(paused), [sound, paused]);
  useLayoutEffect(() => {
    const el = cardEl.current;
    // offset* ignore the card's own ease, so the art holds still under it.
    cardBox.current = el && { cx: el.parentElement.offsetLeft + el.offsetLeft + el.offsetWidth / 2, cy: el.parentElement.offsetTop + el.offsetTop + el.offsetHeight / 2, w: el.offsetWidth };
  });
  // Leaving the ring: the room goes quiet.
  useEffect(() => () => sound.mood("quiet"), [sound]);

  const pause = () => {
    if (fight.current.result) return;
    fight.current.holds = [];
    setPaused(true);
  };
  useKeys(fight, !paused && !intro, pause);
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
  const clock = `0:${String(Math.ceil(f.clock)).padStart(2, "0")}`;
  const h = half.current;
  const s = stamp.current;
  const spot = s.left > 0 && v.drawn ? stampSpot(h, v.zoom, s.side) : null;
  const sc = scene.current;
  const corner = easeInOut(sc.corner);
  const cornered = sc.corner > 0;
  // He walks back to his corner as the camera leaves; your gloves drop to your knees.
  const figure = Math.max(0, 1 - sc.corner * 2);
  const hall = { camera: v.camera, zoom: v.zoom, shake: v.offset, pan: v.pan, rig: v.rig, light: v.light, flash: v.flash, clock, reduced, round, corner, half: h };
  const camera = v.drawn ? cameraFor(v, h, corner) : null;
  const board = hallDrawn && camera ? rigMatrix(camera, v.rig) : null;
  const staged = rive || riveGloves;
  const cardAt = INTRO.length - sc.intro - sc.card;
  const fighter = (pose) => (
    <g transform={`translate(${FIGHTER.x + v.at} ${FIGHTER.y}) scale(${FIGHTER.scale})`}>
      <Boxer
        pose={pose}
        ring={f.phase === "open" && !f.hurt ? f.opening.left / f.opening.total : 0}
        impact={f.hurt?.hand}
        chances={f.phase === "open" ? [f.opening.max - f.opening.used, f.opening.max] : null}
        low={v.low}
        marksOnly={riveDrawn}
      />
    </g>
  );

  return (
    <div className="absolute inset-0 select-none">
      <div ref={stage} {...(paused ? {} : pointer)} className="absolute inset-0 touch-none">
        {v.drawn && (
          <>
            {!hallDrawn && <Ring {...hall} />}
            {!riveDrawn && (
              <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true" style={{ opacity: figure, visibility: figure > 0 ? "visible" : "hidden" }}>
                <g transform={worldTransform(v)}>
                  {fighter(v.drawn)}
                  {v.ghost > 0 && (
                    <g opacity={v.ghost * 0.4} transform={`translate(${v.ghost * 34} ${-v.ghost * 10})`}>
                      {fighter(v.drawn)}
                    </g>
                  )}
                </g>
              </svg>
            )}
            {staged && (
              <RiveStage
                view={v}
                fight={f}
                half={h}
                camera={camera}
                figure={figure}
                reduced={reduced}
                hall={riveHall && rive}
                fighter={rive}
                gloves={riveGloves}
                card={intro ? { t: cardAt, box: cardBox.current } : null}
                onReady={() => {
                  setRiveDrawn(rive);
                  setGlovesDrawn(riveGloves);
                  setHallDrawn(riveHall && rive);
                  setLensDrawn(true);
                }}
                onFail={() => {
                  setRive(false);
                  setRiveDrawn(false);
                  setRiveGloves(false);
                  setGlovesDrawn(false);
                  setRiveHall(false);
                  setHallDrawn(false);
                  setLensDrawn(false);
                }}
              />
            )}
            <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true" style={{ opacity: figure, visibility: figure > 0 ? "visible" : "hidden" }}>
              {riveDrawn && (
                <>
                  {/* His marks belong to him: your Rive gloves, drawn on the canvas below, cover them. */}
                  <mask id={marks} maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000">
                    <rect x="-2000" y="-2000" width="6000" height="6000" fill="white" />
                    {glovesDrawn && (
                      <>
                        <GloveShape side="left" {...v.left} />
                        <GloveShape side="right" {...v.right} />
                      </>
                    )}
                  </mask>
                  <g mask={`url(#${marks})`}>
                    <g transform={worldTransform(v)}>{fighter(v.drawn)}</g>
                  </g>
                </>
              )}
              {!glovesDrawn && (
                <>
                  <PlayerGlove side="left" {...v.left} />
                  <PlayerGlove side="right" {...v.right} />
                </>
              )}
              {!lensDrawn && v.rush > 0 && <Rush amount={v.rush} side={f.slip.kind === "slipLeft" ? 1 : -1} half={h} />}
            </svg>
            {board && (
              <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
                <g transform={`matrix(${board.join(" ")})`}>
                  <text y={BOARD.drop + 31} textAnchor="middle" className="font-mono" fontSize="15" letterSpacing="0.2em" fill="var(--sp-muted)">
                    ROUND {round}
                  </text>
                  <text y={BOARD.drop + 74} textAnchor="middle" className="font-heading tabular-nums" fontSize="50" fontWeight="700" fill="var(--sp-ink)">
                    {clock}
                  </text>
                </g>
              </svg>
            )}
          </>
        )}
      </div>

      {!lensDrawn && (
        <>
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,transparent_55%,rgb(20_12_14/0.6))]" />
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,transparent_30%,rgb(227_36_43/0.6))] will-change-[opacity]"
            style={{ opacity: v.wash }}
          />
        </>
      )}
      {f.result === "beaten" && <div className="pointer-events-none absolute inset-0 bg-(--sp-ground)" style={{ opacity: blinkAt(f.t) * (1 - corner) }} />}

      {spot && (
        <p
          key={s.id}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: (spot[0] - 720 + h.w) * h.scale, top: (spot[1] - 450 + h.h) * h.scale }}
        >
          <span
            className={`block rounded-sm border-[3px] bg-(--sp-ground)/75 px-3 py-0.5 font-heading text-[1.375rem] leading-8 font-bold tracking-[0.04em] whitespace-nowrap uppercase md:border-4 md:px-4 md:text-[2rem] md:leading-11 ${TONES[s.tone]} ${reduced ? "sp-stamp-still" : "sp-stamp"}`}
            style={{ rotate: s.side < 0 ? "4deg" : "-4deg" }}
          >
            {s.text}
          </span>
        </p>
      )}

      {intro && (
        <p role="status" className="pointer-events-none absolute inset-x-0 top-[34%] flex justify-center">
          <span
            ref={cardEl}
            className="block border-4 border-(--sp-ground) bg-[#EFE8DC] px-8 py-2 font-heading text-5xl leading-none font-bold tracking-[0.04em] text-(--sp-ground) uppercase shadow-[0_4px_0_rgb(0_0_0/0.35)] will-change-transform md:px-12 md:py-3 md:text-7xl"
            style={cardLook(cardAt, reduced)}
          >
            Round {round}
          </span>
        </p>
      )}

      <div inert={cornered || paused} className={`transition-opacity duration-200 ease-out ${cornered ? "opacity-0" : ""}`}>
      <p role="timer" className="sr-only">{clock}</p>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between px-4 pt-4 md:px-14 md:pt-[min(2.75rem,4dvh)]">
        <div className="flex flex-col items-start gap-1 md:gap-2">
          <Tape name="You" value={f.me} color="var(--sp-blue)" tilt="-2deg" />
          <div className="pointer-events-auto -ml-2 flex">
            <button
              type="button"
              onClick={pause}
              className="min-h-11 px-2 text-sm text-(--sp-muted) hover:text-(--sp-ink) focus-visible:outline-2 focus-visible:outline-(--sp-ink)"
            >
              Pause
            </button>
            <SoundToggle off={off} onToggle={onSound} />
          </div>
        </div>
        <Tape name="The Amateur" value={f.him} color="var(--sp-red)" end tilt="1.5deg" />
      </div>

      <p
        className="pointer-events-none absolute inset-x-12 bottom-8 flex min-h-14 items-center justify-center text-center font-heading text-lg leading-6 font-bold text-(--sp-ground) md:inset-x-0 md:bottom-12 md:text-[2rem] md:leading-9"
      >
        <Plate>
          <Prompts fight={f} coach={coach} touch={touch} message={note.current.left > 0 ? note.current.text : null} />
        </Plate>
      </p>
      </div>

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
          <SoundToggle off={off} onToggle={onSound} />
        </div>
      )}

      {children}
    </div>
  );
};

export default Fight;
