import { PUNCHES, answersFor } from "./rules.js";

// One line from your corner between rounds, picked from what really happened.
// Fix the punch that hurt you most; with nothing to fix, raise the bar.

const MOVES = {
  slipLeft: "Slip left",
  slipRight: "Slip right",
  blockLeft: "Block left",
  blockRight: "Block right",
  elbows: "Elbows down",
};
const COUNTS = ["", "once", "twice", "three times", "four times", "five times", "six times", "seven times", "eight times", "nine times"];
const count = (n) => COUNTS[n] ?? `${n} times`;
const nameOf = ({ punch, target }) => `${PUNCHES[punch].label.toLowerCase()}${target === "body" ? " to the body" : ""}`;

const FASTEST_TELL = 0.3;
const TELL_STEP = 0.15;

// f: a finished fight. Ties go to the harder punch, then the one he showed first.
export const coachSays = (f) => {
  const reads = Object.values(f.reads);
  const hits = reads.reduce((sum, r) => sum + r.hits, 0);
  const worst = reads.reduce(
    (a, r) => (!a || r.hits > a.hits || (r.hits === a.hits && PUNCHES[r.punch].damage > PUNCHES[a.punch].damage) ? r : a),
    null,
  );
  const lost = f.result === "lost" || f.result === "beaten";

  if (worst?.hits > 0 && (lost || worst.hits > 1)) {
    return `He caught you with the ${nameOf(worst)} ${count(worst.hits)}. ${MOVES[answersFor(worst)[0]]}.`;
  }
  if (lost) return "You made him miss and let him off. Hit back on the gold ring.";
  if (f.repeats > 1) return "He slipped your repeats. Switch fists every punch.";
  if (f.leaned > 2) return "Too much high guard. Slip him and he opens up.";
  const well = hits === 0 ? "You read every one." : "Good round.";
  if (f.mode === "basics") return `${well} Now try all nine tells.`;
  if (f.tell > FASTEST_TELL + 1e-6) {
    const next = Math.max(FASTEST_TELL, Math.round((f.tell - TELL_STEP) * 20) / 20);
    return `${well} Take the tell time down to ${next.toFixed(2)}s.`;
  }
  return `${well} That’s him at his fastest.`;
};
