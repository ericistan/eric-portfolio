import { memo } from "react";

const INK = "#1A0D10";

// Three strips that repeat for ever, so he can circle you as long as he likes.
// Each slides at its own speed: the crowd barely, the canvas underfoot the most.
const POST_GAP = 1112;
const TILE = { crowd: 432, ropes: POST_GAP * 2, floor: 1800 };
const SPEED = { crowd: 0.3, ropes: 1, floor: 1.35 };

// Drawn well past the 1440 x 900 frame so leaning never shows an edge.
const LEFT = -900;
const RIGHT = 2340;

const Crowd = memo(() => (
  <g fill="var(--sp-sunken)">
    {Array.from({ length: 54 }, (_, i) => (
      <circle key={i} cx={LEFT + i * 72} cy="262" r={[34, 40, 32, 42, 34, 38][i % 6]} />
    ))}
  </g>
));
Crowd.displayName = "Crowd";

const POSTS = Array.from({ length: 7 }, (_, i) => ({ x: 134 + (i - 1) * POST_GAP, color: i % 2 ? "var(--sp-blue)" : "var(--sp-red)" }));
const rope = (y) => POSTS.map(({ x }) => `M${x + 60} ${y} Q${x + 30 + POST_GAP / 2} ${y + 34} ${x + POST_GAP} ${y}`).join(" ");
const ROPES = [
  [306, "var(--sp-red)"],
  [414, "var(--sp-ink)"],
  [522, "var(--sp-blue)"],
].map(([y, color]) => ({ d: rope(y), color }));

const Ropes = memo(() => (
  <g>
    {POSTS.map(({ x, color }) => (
      <g key={x} stroke={INK} strokeWidth="6" strokeLinejoin="round">
        <path d={`M${x + 12} 250 h36 V640 h-36 Z`} fill="#8B8583" />
        <path d={`M${x} 282 h60 V546 h-60 Z`} fill={color} />
      </g>
    ))}
    <path d={ROPES.map(({ d }) => d).join(" ")} stroke={INK} strokeWidth="18" />
    {ROPES.map(({ d, color }) => (
      <path key={color} d={d} stroke={color} strokeWidth="10" />
    ))}
  </g>
));
Ropes.displayName = "Ropes";

// Scuffs, so the canvas has something to move.
const SCUFFS = [[120, 684, 44], [520, 742, 70], [860, 676, 36], [1130, 806, 92], [1480, 712, 54], [1690, 860, 80]];
const Floor = memo(() => (
  <g fill={INK} opacity="0.1">
    {[-1, 0, 1, 2].flatMap((n) =>
      SCUFFS.map(([x, y, r]) => <ellipse key={`${n}:${x}`} cx={x + n * TILE.floor} cy={y} rx={r} ry={r * 0.13} />),
    )}
  </g>
));
Floor.displayName = "Floor";

// pan: how far round you have turned. shift: extra drift for the crowd when you lean.
const Ring = ({ pan = 0, shift = 0 }) => {
  const slide = (layer, extra = 0) => {
    const size = TILE[layer];
    const x = (((extra - pan * SPEED[layer]) % size) + size) % size;
    return `translate(${x === 0 ? 0 : x - size} 0)`;
  };
  return (
    <g fill="none">
      <path d={`M${LEFT} 262 H${RIGHT} V660 H${LEFT} Z`} fill="var(--sp-sunken)" />
      <g transform={slide("crowd", shift)}>
        <Crowd />
      </g>
      <path d="M695 -600 H745 L1112 640 H328 Z" fill="var(--sp-raised)" opacity="0.75" />
      <path d={`M${LEFT} 640 H${RIGHT} V1500 H${LEFT} Z`} fill="var(--sp-canvas)" />
      <path d="M328 640 H1112 L1500 1500 H-60 Z" fill="#FFFFFF" opacity="0.45" />
      <g transform={slide("floor")}>
        <Floor />
      </g>
      <path d={`M${LEFT} 640 H${RIGHT}`} stroke={INK} strokeWidth="8" />
      <g transform={slide("ropes")}>
        <Ropes />
      </g>
    </g>
  );
};

export default Ring;
