import { memo } from "react";
import { BOARD, worldTransform } from "./view";

const INK = "#1A0D10";

// Strips that repeat for ever, so he can circle you as long as he likes.
// Each slides at its own speed: the far crowd barely, the canvas underfoot the most.
const POST_GAP = 1112;
const TILE = { crowd: 432, ropes: POST_GAP * 2, floor: 1800 };
const SPEED = { ropes: 1, floor: 1.35 };

// Drawn well past the 1440 x 900 frame so leaning never shows an edge.
const LEFT = -900;
const RIGHT = 2340;
const FLOOR = 640;

// Three rows of crowd, far to near. Farther rows are smaller, dimmer and closer
// to the haze; each slides less when you lean or turn. rise: how far they
// stand up while he's open.
const ROWS = [
  { gap: 48, y: 236, r: 15, fill: "var(--sp-haze)", opacity: 0.3, speed: 0.2, lean: 0.5, rise: 8 },
  { gap: 72, y: 292, r: 24, fill: "var(--sp-raised)", opacity: 0.9, speed: 0.3, lean: 0.35, rise: 14 },
  { gap: 108, y: 372, r: 34, fill: INK, opacity: 1, speed: 0.42, lean: 0.2, rise: 22 },
];
const SIZES = [1, 0.88, 1.08, 0.94, 1.02, 0.9];
const LIFTS = [0, 7, -5, 3, -2, 6];

// A head and shoulders that run down behind the canvas.
const person = (x, y, r) =>
  `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z` +
  `M${x - 1.75 * r} 720 V${y + 1.7 * r} Q${x - 1.75 * r} ${y + 0.9 * r} ${x} ${y + 0.9 * r} Q${x + 1.75 * r} ${y + 0.9 * r} ${x + 1.75 * r} ${y + 1.7 * r} V720 Z`;

const rowPath = ({ gap, y, r }) => {
  const people = [];
  for (let x = LEFT - TILE.crowd, i = 0; x < RIGHT + TILE.crowd; x += gap, i += 1) {
    people.push(person(x, y + LIFTS[i % 6], r * SIZES[i % 6]));
  }
  return people.join("");
};

const Crowd = memo(({ row }) => <path d={rowPath(ROWS[row])} fill={ROWS[row].fill} opacity={ROWS[row].opacity} />);
Crowd.displayName = "Crowd";

// Camera flashes: x across a 2400 strip, row, size, when in its cycle, seconds per cycle.
const FLASH_SPAN = 2400;
const FLASHES = [
  [80, 1, 11, 0.1, 2.3], [330, 0, 8, 0.55, 3.1], [610, 2, 14, 0.8, 2.7], [790, 1, 10, 0.3, 3.4],
  [1020, 0, 8, 0.7, 2.1], [1260, 2, 13, 0.05, 3.0], [1490, 1, 11, 0.45, 2.5], [1720, 0, 9, 0.9, 3.6],
  [1930, 2, 12, 0.65, 2.2], [2180, 1, 10, 0.2, 2.9],
];
const SPARKLE = "M0 -1 Q0 0 1 0 Q0 0 0 1 Q0 0 -1 0 Q0 0 0 -1 Z";

// The crowd holds its breath on a tell.
const Flashes = ({ clock, pan, shift, open, hush }) =>
  FLASHES.map(([x0, row, size, offset, period]) => {
    const phase = (clock / period + offset) % 1;
    const glow = phase < 0.05 ? (1 - phase / 0.05) * (1 - hush) : 0;
    if (glow < 0.02) return null;
    const { y, speed, rise } = ROWS[row];
    const x = ((((x0 - pan * speed + shift * ROWS[row].lean) % FLASH_SPAN) + FLASH_SPAN) % FLASH_SPAN) - 480;
    return (
      <g key={x0} transform={`translate(${x} ${y - 14 - rise * open})`} fill="var(--sp-lamp)" opacity={glow}>
        <circle r={size * 2.4} opacity="0.25" />
        <path d={SPARKLE} transform={`scale(${size * 1.6})`} />
      </g>
    );
  });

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

// The truss and its lamps, with y = 0 at the truss. The board hangs from its middle.
const LAMPS = [528, 598, 842, 912];
const LAMP_DROP = 40;
const Rig = memo(() => (
  <g stroke={INK} strokeWidth="6" strokeLinejoin="round">
    <path d="M460 -2000 V-14 M980 -2000 V-14" strokeWidth="4" />
    <path d={`M440 -16 H1000 V0 H440 Z`} fill="var(--sp-sunken)" />
    <path d={Array.from({ length: 14 }, (_, i) => `M${440 + i * 40} 0 L${460 + i * 40} -16 L${480 + i * 40} 0`).join("")} stroke="var(--sp-rule)" strokeWidth="3" />
    {LAMPS.map((x) => (
      <g key={x}>
        <path d={`M${x} 0 V10`} strokeWidth="4" />
        <path d={`M${x - 18} 10 H${x + 18} L${x + 30} ${LAMP_DROP} H${x - 30} Z`} fill="var(--sp-sunken)" />
        <ellipse cx={x} cy={LAMP_DROP} rx="26" ry="7" fill="var(--sp-lamp)" />
      </g>
    ))}
    <path d={`M650 0 V${BOARD.drop} M790 0 V${BOARD.drop}`} strokeWidth="4" />
    <rect x="620" y={BOARD.drop} width="200" height={BOARD.h} rx="10" fill="var(--sp-ground)" />
    <rect x="630" y={BOARD.drop + 10} width="180" height={BOARD.h - 20} rx="5" stroke="var(--sp-rule)" strokeWidth="3" fill="none" />
  </g>
));
Rig.displayName = "Rig";

// Between rounds, on your stool: the ropes either side of your corner run in
// close past you toward the far side. Wide at the screen edge, thin where they
// meet the ring. A flat stand-in for the Rive hall's camera move.
const STOOL_ROPES = [
  [170, 300, "var(--sp-red)"],
  [370, 360, "var(--sp-ink)"],
  [570, 420, "var(--sp-blue)"],
];
const Stool = ({ amount, half, reduced }) => (
  <g opacity={amount}>
    <rect x="0" y="0" width="1440" height="900" fill="var(--sp-ground)" opacity="0.3" />
    {[-1, 1].map((side) => {
      const edge = 720 + side * (half.w + 40);
      const inner = 720 + side * half.w * 0.42;
      const slide = reduced ? 0 : side * 90 * (1 - amount);
      return (
        <g key={side} transform={`translate(${slide} 0)`} stroke={INK} strokeWidth="6" strokeLinejoin="round">
          {STOOL_ROPES.map(([near, far, color]) => (
            <path key={near} d={`M${edge} ${near - 26} L${inner} ${far - 5} L${inner} ${far + 5} L${edge} ${near + 26} Z`} fill={color} />
          ))}
        </g>
      );
    })}
  </g>
);

// The hall: everything behind him. Takes the camera and the state of the fight
// as plain numbers, so another renderer can take the same props.
// camera: { x, rot } your lean. zoom, shake: [x, y] from the view. pan: how far
// round you have turned. rig: the truss height. light: { tell, open }, 0 to 1.
// flash: clock for the camera flashes. clock: the round clock as text. round:
// for the board. corner: 0 to 1, how far you have sat down on your stool.
// half: how much of the 1440 x 900 ring the screen shows, from its centre.
const Ring = ({ camera, zoom, shake, pan = 0, rig, light, flash, clock, reduced, round = 1, corner = 0, half }) => {
  const slide = (size, speed, extra = 0) => {
    const x = (((extra - pan * speed) % size) + size) % size;
    return `translate(${x === 0 ? 0 : x - size} 0)`;
  };
  const shift = -camera.x;
  const { tell, open } = light;
  // The cone narrows onto him on a tell; the pool under him narrows with it.
  const top = rig + LAMP_DROP;
  const w = 330 - 110 * tell;
  const cone = (k) => `M${720 - 220 * k} ${top} H${720 + 220 * k} L${720 + w * k} 716 H${720 - w * k} Z`;
  const sweep = reduced ? 0 : (1 - open) * 24;

  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
      <g transform={worldTransform({ camera, zoom, offset: shake })} fill="none">
        {[90, 150, 200].map((y) => (
          <path key={y} d={`M${LEFT} ${y} H${RIGHT} V340 H${LEFT} Z`} fill="var(--sp-haze)" opacity="0.035" />
        ))}
        {ROWS.map((row, i) => (
          <g key={row.gap}>
            <g transform={`translate(0 ${-row.rise * open})`}>
              <g transform={slide(TILE.crowd, row.speed, shift * row.lean)}>
                <Crowd row={i} />
              </g>
            </g>
            {i < 2 && <path d={`M${LEFT} ${row.y + 10} H${RIGHT} V${row.y + 110} H${LEFT} Z`} fill="var(--sp-haze)" opacity="0.07" />}
          </g>
        ))}
        {!reduced && <Flashes clock={flash} pan={pan} shift={shift} open={open} hush={tell} />}
        <path d={`M${LEFT} ${FLOOR} H${RIGHT} V1500 H${LEFT} Z`} fill="var(--sp-canvas)" />
        <path d={`M${LEFT} ${FLOOR} H${RIGHT} V1500 H${LEFT} Z`} fill={INK} opacity="0.3" />
        <g transform={slide(TILE.floor, SPEED.floor)}>
          <Floor />
        </g>
        <path d={`M${LEFT} ${FLOOR} H${RIGHT}`} stroke={INK} strokeWidth="8" />
        <g transform={slide(TILE.ropes, SPEED.ropes)}>
          <Ropes />
        </g>

        <path d={`M${LEFT} -2000 H${RIGHT} V1500 H${LEFT} Z`} fill="var(--sp-ground)" opacity={0.34 * tell} />
        <path d={cone(1)} fill="var(--sp-lamp)" opacity="0.08" />
        <path d={cone(0.62)} fill="var(--sp-lamp)" opacity="0.07" />
        <path d={`M${720 - w * 0.8} ${FLOOR} H${720 + w * 0.8} L${720 + w * 1.9} 1500 H${720 - w * 1.9} Z`} fill="var(--sp-lamp)" opacity="0.22" />
        <ellipse cx="720" cy="716" rx={w * 1.02} ry={w * 0.19} stroke="var(--sp-rule)" strokeWidth="6" opacity="0.5" />
        <ellipse cx="720" cy="716" rx={w * 0.9} ry={w * 0.16} fill="var(--sp-lamp)" opacity="0.4" />
        {open > 0.01 && (
          <g opacity={open}>
            <path d={cone(0.8)} transform={`rotate(${sweep} 720 ${top})`} fill="var(--sp-gold)" opacity="0.2" />
            <ellipse cx="720" cy="716" rx={w * 0.8} ry={w * 0.14} fill="var(--sp-gold)" opacity="0.45" />
          </g>
        )}

        <g transform={`translate(0 ${rig})`}>
          <Rig />
          <text x="720" y={BOARD.drop + 31} textAnchor="middle" className="font-mono" fontSize="15" letterSpacing="0.2em" fill="var(--sp-muted)">
            ROUND {round}
          </text>
          <text x="720" y={BOARD.drop + 74} textAnchor="middle" className="font-heading tabular-nums" fontSize="50" fontWeight="700" fill="var(--sp-ink)">
            {clock}
          </text>
        </g>
      </g>
      {corner > 0 && <Stool amount={corner} half={half} reduced={reduced} />}
    </svg>
  );
};

export default Ring;
