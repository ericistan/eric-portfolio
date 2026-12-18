import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { isTouch, onTouchChange } from "../../lib/pointerMode";
import { useSafeReducedMotion } from "../../lib/useSafeReducedMotion";
import Boxer from "./Boxer";
import Fight from "./Fight";
import { loadHall } from "./ring3d/load";
import { MODES, PUNCHES, attackKey } from "./rules";
import POSES from "./poses";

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

const CARDS = {
  start: { title: "Sparring partner", pose: "stance", card: "bg-white text-(--sp-ground)", foot: "bg-(--sp-red) text-white", button: "bg-(--sp-ink) text-(--sp-ground)" },
  won: { pose: "down", card: "bg-(--sp-gold) text-(--sp-ground)", foot: "bg-(--sp-ground) text-(--sp-ink)", button: "bg-(--sp-ink) text-(--sp-ground)" },
  lost: { pose: "taunt", card: "bg-(--sp-raised) text-(--sp-ink)", foot: "bg-(--sp-ink) text-(--sp-ground)", button: "bg-(--sp-ground) text-(--sp-ink)" },
};
const RESULTS = {
  down: { look: "won", title: "He’s down" },
  points: { look: "won", pose: "tired", title: "Yours on points" },
  lost: { look: "lost", title: "He’ll be talking" },
  beaten: { look: "lost", title: "He’ll be talking" },
};

const seconds = (n) => `${n.toFixed(2)}s`;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const Card = ({ result, onStart }) => {
  const { look = "start", ...over } = result ? RESULTS[result.result] : {};
  const { title, pose, card, foot, button } = { ...CARDS[look], ...over };
  const times = result ? Object.values(result.reads).flatMap((r) => r.times) : [];
  const start = useRef(null);
  useEffect(() => {
    if (result) start.current?.focus({ preventScroll: true });
  }, [result]);

  return (
    <section className={`flex w-full max-w-104 flex-col overflow-hidden rounded-xl ${card}`}>
      <h1 className="px-7 pt-8 text-[clamp(3rem,14vw,4.75rem)] leading-none font-bold tracking-[-0.02em] uppercase">{title}</h1>
      <svg viewBox="-20 20 440 400" preserveAspectRatio="xMidYMax meet" className="block h-[min(23.5rem,36dvh)] w-full" aria-hidden="true" style={{ "--sp-ink": look === "lost" ? "#FAF7F3" : "#140C0E" }}>
        <g transform={pose === "down" ? "translate(0 -130)" : undefined}>
          <Boxer pose={POSES[pose]} />
        </g>
      </svg>
      <div className={`relative flex min-h-24 items-center justify-between gap-4 px-7 py-5 ${foot}`}>
        <p className="leading-6">
          {result ? plural(result.counters, "clean counter") : "One round"}
          <br />
          {result ? (times.length > 0 ? `Fastest read ${seconds(Math.min(...times))}` : "No clean reads") : "30 seconds"}
        </p>
        <button ref={start} type="button" onClick={onStart} className={`min-h-12 shrink-0 rounded-lg px-5 font-semibold ${button} focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current`}>
          {result ? "Go again" : "Start round"}
        </button>
      </div>
    </section>
  );
};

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

const SparringPartner = () => {
  const reduced = useSafeReducedMotion();
  const [touch, setTouch] = useState(false);
  const [round, setRound] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState("basics");
  const [tell, setTell] = useState(0.6);

  useEffect(() => {
    setTouch(isTouch());
    return onTouchChange(setTouch);
  }, []);

  // Fetch the 3D hall while they read the title card, so the round starts in it.
  useEffect(() => {
    if (reduced) return;
    const id = (window.requestIdleCallback ?? setTimeout)(() => loadHall().catch(() => {}));
    return () => (window.cancelIdleCallback ?? clearTimeout)(id);
  }, [reduced]);

  const start = () => {
    setRound((n) => n + 1);
    setPlaying(true);
  };

  return (
    <main style={PALETTE} className="fixed inset-0 z-[1000] overflow-y-auto overscroll-contain bg-(--sp-ground) text-(--sp-ink)" data-lenis-prevent>
      {playing ? (
        <Fight
          key={round}
          mode={mode}
          tell={tell}
          coach={round === 1}
          reduced={reduced}
          touch={touch}
          onOver={(f) => {
            setResult(f);
            setPlaying(false);
          }}
          onQuit={() => setPlaying(false)}
        />
      ) : (
        <div className="mx-auto flex min-h-full max-w-260 flex-col gap-8 px-5 py-6 md:px-10 md:py-10">
          <Link to="/" className={`inline-flex min-h-11 items-center self-start text-(--sp-muted) hover:text-(--sp-ink) ${FOCUS}`}>
            Back to Eric’s site
          </Link>
          <div className="my-auto grid items-center gap-10 lg:grid-cols-[26rem_1fr] lg:gap-16">
            <Card result={result} onStart={start} />
            <div className="flex flex-col gap-8">
              {result ? <Reads fight={result} /> : <HowTo touch={touch} all={mode === "all"} />}
              <Settings mode={mode} setMode={setMode} tell={tell} setTell={setTell} />
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default SparringPartner;
