import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { isTouch, onTouchChange } from "../../lib/pointerMode";
import { useSafeReducedMotion } from "../../lib/useSafeReducedMotion";
import Boxer from "./Boxer";
import { coachSays } from "./coach";
import Fight, { TORN } from "./Fight";
import { MODES, PUNCHES, attackKey } from "./rules";
import POSES from "./poses";
import { loadRive } from "./riveFile";
import { createSound, soundIsOff } from "./sound";
import SoundToggle from "./SoundToggle";
import TitleHall from "./TitleHall";

// The game's own boxing palette, kept off the rest of the site.
const PALETTE = {
  "--sp-ground": "#140C0E",
  "--sp-sunken": "#260F14",
  "--sp-raised": "#4A0F18",
  "--sp-rule": "#6B3A40",
  "--sp-ink": "#FAF7F3",
  "--sp-muted": "#CDB9B4",
  "--sp-gold": "#FFC629",
  "--sp-red": "#E3242B",
  "--sp-blue": "#2257E7",
  "--sp-canvas": "#DCD6CC",
  "--sp-lamp": "#FFE2A8",
  "--sp-haze": "#8A5A5F",
};

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--sp-ink)";

const RESULTS = {
  down: { won: true, title: "He’s down" },
  points: { won: true, title: "Yours on points" },
  lost: { won: false, title: "He’ll be talking" },
  beaten: { won: false, title: "He’ll be talking" },
};

const seconds = (n) => `${n.toFixed(2)}s`;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const Card = ({ onStart }) => (
  <section className="flex w-full max-w-104 flex-col overflow-hidden rounded-xl bg-white text-(--sp-ground)">
    <h1 className="px-7 pt-8 text-[clamp(3rem,14vw,4.75rem)] leading-none font-bold tracking-[-0.02em] uppercase">Sparring partner</h1>
    <svg viewBox="-20 20 440 400" preserveAspectRatio="xMidYMax meet" className="block h-[min(23.5rem,36dvh)] w-full" aria-hidden="true" style={{ "--sp-ink": "#140C0E" }}>
      <Boxer pose={POSES.stance} />
    </svg>
    <div className="relative flex min-h-24 items-center justify-between gap-4 bg-(--sp-red) px-7 py-5 text-white">
      <p className="leading-6">
        One round
        <br />
        30 seconds
      </p>
      <button type="button" onClick={onStart} className="min-h-12 shrink-0 rounded-lg bg-(--sp-ink) px-5 font-semibold text-(--sp-ground) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">
        Start round
      </button>
    </div>
  </section>
);

const CONTROLS = [
  { keys: ["A", "D"], does: "Slip left or right", touch: "Swipe left or right" },
  { keys: ["Q", "E"], does: "Block left or right, held", touch: "Hold that side" },
  { keys: ["W", "↑"], does: "High guard, held: stops jabs and crosses, costs energy", touch: "Hold both sides" },
  { keys: ["S", "↓"], does: "Elbows down, held", touch: "Swipe down and hold" },
  { keys: ["J", "K"], does: "Left fist, right fist. Switch between them, or he slips", touch: "Tap that side while he’s open" },
];

const HowTo = ({ touch, all }) => (
  <div>
    <h2 className="text-2xl leading-8 font-bold">Make him miss, then hit back</h2>
    <p className="mt-2 max-w-[52ch] text-(--sp-muted)">
      Watch his hips and the badge on his belt, then go to the side the punch comes from.{" "}
      {all && "Blocking only takes half off an uppercut to the head, so slip it. A down arrow means he’s going to the body: elbows down. "}When the gold ring appears, he’s open: three punches after a slip, one after a block, none from a high guard. His first three punches show you the answer.
    </p>
    <dl className="mt-6 border-t border-(--sp-rule)">
      {CONTROLS.filter(({ keys }) => all || keys[0] !== "S").map(({ keys, does, touch: gesture }) => (
        <div key={does} className="flex min-h-13 items-center gap-4 border-b border-(--sp-rule) py-2">
          <dt className={touch ? "w-44 shrink-0" : "flex w-22 shrink-0 gap-2"}>
            {touch
              ? gesture
              : keys.map((k) => (
                  <kbd key={k} className="inline-flex size-9 items-center justify-center rounded-lg bg-(--sp-ink) font-mono font-semibold text-(--sp-ground)">{k}</kbd>
                ))}
          </dt>
          <dd className="text-(--sp-muted)">{does}</dd>
        </div>
      ))}
    </dl>
  </div>
);

const Reads = ({ fight }) => (
  <div>
    <h2 className="text-2xl leading-8 font-bold">How you read him</h2>
    <table className="mt-4 w-full text-left tabular-nums">
      <thead>
        <tr className="border-b border-(--sp-rule) text-sm">
          <th className="py-2 font-semibold">Punch</th>
          <th className="py-2 font-semibold">Beaten</th>
          <th className="py-2 text-right font-semibold">Average read</th>
        </tr>
      </thead>
      <tbody>
        {Object.values(fight.reads).map((r) => (
          <tr key={attackKey(r)} className="border-b border-(--sp-rule)">
            <td className="py-2.5">{PUNCHES[r.punch].label}{r.target === "body" ? ", body" : ""}</td>
            <td className="py-2.5 text-(--sp-muted)">{r.beaten} of {r.seen}</td>
            <td className="py-2.5 text-right text-(--sp-muted)">
              {r.times.length > 0 ? seconds(r.times.reduce((a, b) => a + b, 0) / r.times.length) : "None"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Settings = ({ mode, setMode, tell, setTell }) => (
  <div className="flex flex-col gap-6">
    <fieldset>
      <legend className="mb-2 font-semibold">His punches</legend>
      <div className="flex flex-wrap gap-2">
        {Object.entries(MODES).map(([id, { label }]) => (
          <label
            key={id}
            className="flex min-h-11 items-center rounded-lg border border-(--sp-rule) px-4 text-(--sp-muted) has-checked:border-(--sp-ink) has-checked:text-(--sp-ink) has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-(--sp-ink)"
          >
            <input type="radio" name="mode" value={id} checked={mode === id} onChange={() => setMode(id)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
    <label className="block max-w-sm">
      <span className="flex justify-between">
        <span className="font-semibold">Time to read each tell</span>
        <span className="text-(--sp-muted) tabular-nums">{seconds(tell)}</span>
      </span>
      <input
        type="range"
        min="0.3"
        max="1"
        step="0.05"
        value={tell}
        onChange={(e) => setTell(Number(e.target.value))}
        className={`mt-2 h-11 w-full accent-(--sp-red) ${FOCUS}`}
      />
    </label>
  </div>
);

// Between rounds, on your stool in the hall: how it went, a word from your
// corner, the settings for the next one. Focus starts on the result.
const Corner = ({ result, onStart, settings, off, onSound }) => {
  const { won, title } = RESULTS[result.result];
  const times = Object.values(result.reads).flatMap((r) => r.times);
  const heading = useRef(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <section aria-labelledby="sp-result" className="sp-corner absolute inset-0 overflow-y-auto overscroll-contain">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_bottom,transparent_20%,rgb(20_12_14/0.94)_44%)] lg:bg-[linear-gradient(to_right,rgb(20_12_14/0.9)_8%,transparent_46%)]" />
      <div className="relative flex min-h-full flex-col gap-10 px-5 pt-[36dvh] pb-10 md:px-10 lg:grid lg:grid-cols-[minmax(0,26rem)_1fr_minmax(0,25rem)] lg:items-center lg:gap-8 lg:px-14 lg:py-12">
        <div className="flex flex-col items-start gap-5">
          <h1
            id="sp-result"
            ref={heading}
            tabIndex={-1}
            className={`text-[clamp(2.75rem,12vw,4.75rem)] leading-none font-bold tracking-[-0.02em] text-balance uppercase outline-none ${won ? "text-(--sp-gold)" : "text-(--sp-ink)"}`}
          >
            {title}
          </h1>
          <p className="text-(--sp-muted) tabular-nums">
            {plural(result.counters, "clean counter")}. {times.length > 0 ? `Fastest read ${seconds(Math.min(...times))}.` : "No clean reads."}
          </p>
          <div>
            <p className="mb-2 text-sm text-(--sp-muted)">Your corner</p>
            <p
              className="max-w-[24rem] bg-[#EFE8DC] px-4 py-2 text-pretty font-heading text-xl leading-7 font-bold text-(--sp-ground) shadow-[0_2px_0_rgb(0_0_0/0.35)] md:px-5 md:text-2xl md:leading-8"
              style={{ clipPath: TORN, rotate: "-1.5deg" }}
            >
              {coachSays(result)}
            </p>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="button" onClick={onStart} className={`min-h-12 rounded-lg bg-(--sp-ink) px-6 font-semibold text-(--sp-ground) transition-transform duration-150 ease-out active:scale-[0.97] ${FOCUS}`}>
              Go again
            </button>
            <Link to="/" className={`inline-flex min-h-11 items-center text-(--sp-muted) hover:text-(--sp-ink) ${FOCUS}`}>
              Back to Eric’s site
            </Link>
          </div>
        </div>
        <div className="flex flex-col gap-8 rounded-xl bg-(--sp-ground)/90 lg:col-start-3 lg:p-6">
          <Reads fight={result} />
          <Settings {...settings} />
        </div>
      </div>
      <SoundToggle off={off} onToggle={onSound} className="absolute top-3 right-3 md:top-6 md:right-8" />
    </section>
  );
};

const SparringPartner = () => {
  const reduced = useSafeReducedMotion();
  const [touch, setTouch] = useState(false);
  const [round, setRound] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState("basics");
  const [tell, setTell] = useState(0.6);
  // Nothing audible until the first Start round: the context is made in that click.
  const [sound] = useState(createSound);
  const [off, setOff] = useState(false);

  useEffect(() => {
    setTouch(isTouch());
    return onTouchChange(setTouch);
  }, []);

  useEffect(() => {
    setOff(soundIsOff());
    return () => sound.dispose();
  }, [sound]);

  const toggleSound = (next) => {
    setOff(next);
    sound.setOff(next);
  };
  const toggle = useRef(toggleSound);
  toggle.current = toggleSound;
  const quiet = useRef(off);
  quiet.current = off;
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== "KeyM" || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      toggle.current(!quiet.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Fetch the Rive runtime and file while they read the title card, so the round starts in the hall.
  useEffect(() => {
    const id = (window.requestIdleCallback ?? setTimeout)(() => loadRive().catch(() => {}));
    return () => (window.cancelIdleCallback ?? clearTimeout)(id);
  }, []);

  const start = () => {
    sound.start();
    setRound((n) => n + 1);
    setResult(null);
    setPlaying(true);
  };
  const settings = { mode, setMode, tell, setTell };

  return (
    <main style={PALETTE} className="fixed inset-0 z-[1000] overflow-y-auto overscroll-contain bg-(--sp-ground) text-(--sp-ink)" data-lenis-prevent>
      {playing ? (
        <Fight
          round={round}
          mode={mode}
          tell={tell}
          coach={round === 1}
          reduced={reduced}
          touch={touch}
          sound={sound}
          off={off}
          onSound={toggleSound}
          onOver={setResult}
          onQuit={() => setPlaying(false)}
        >
          {result && <Corner result={result} onStart={start} settings={settings} off={off} onSound={toggleSound} />}
        </Fight>
      ) : (
        <>
          <TitleHall reduced={reduced} />
          <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_bottom,rgb(20_12_14/0.35),rgb(20_12_14/0.82)_55%)] lg:bg-[linear-gradient(to_right,rgb(20_12_14/0.2)_15%,rgb(20_12_14/0.86)_52%)]" />
          <div className="relative mx-auto flex min-h-full max-w-260 flex-col gap-8 px-5 py-6 md:px-10 md:py-10">
            <div className="flex items-center justify-between gap-4">
              <Link to="/" className={`inline-flex min-h-11 items-center text-(--sp-muted) hover:text-(--sp-ink) ${FOCUS}`}>
                Back to Eric’s site
              </Link>
              <SoundToggle off={off} onToggle={toggleSound} className="-mr-2" />
            </div>
            <div className="my-auto grid items-center gap-10 lg:grid-cols-[26rem_1fr] lg:gap-16">
              <Card onStart={start} />
              <div className="flex flex-col gap-8">
                <HowTo touch={touch} all={mode === "all"} />
                <Settings {...settings} />
                <p className="text-sm text-(--sp-muted)">The painted crowd behind the ring is AI-generated. Everything else in the fight is drawn and rigged in Rive.</p>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
};

export default SparringPartner;
