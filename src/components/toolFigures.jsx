// Characters that stand in the tools boxes. Each one is an artboard (with a
// state machine of the same name) in /rive/figures.riv, plus an SVG of its
// rest pose that shows while Rive loads, if it fails, and for reduced motion.
// `body` picks the matter-js shape: a capsule or a circle. `size` is the
// artboard in Rive units and `scale` is CSS px per unit. `walkSpeed` is how fast it
// paces the box before the drop, in px per second.

// One artboard unit in CSS px, per character.
const STICKMAN_SCALE = 0.61;
const DUCK_SCALE = 0.69;
const BOT_SCALE = 0.65;
const px = (units, scale) => units * scale;

const StickmanSvg = (props) => (
  <svg
    width={px(72, STICKMAN_SCALE)}
    height={px(160, STICKMAN_SCALE)}
    viewBox="0 -4 36 80"
    fill="none"
    {...props}
  >
    <g className="stickman-body">
      <circle cx="18" cy="7.25" r="8.75" />
      <path d="M18 16v28" />
      <path className="stickman-arm-l" d="M18 22l-10 12" />
      <path className="stickman-arm-r" d="M18 22l10 12" />
      <path d="M18 44l-8 30M18 44l8 30" />
    </g>
  </svg>
);

// Drawn on the 88 x 80 artboard grid.
const DuckSvg = (props) => (
  <svg
    width={px(88, DUCK_SCALE)}
    height={px(80, DUCK_SCALE)}
    viewBox="0 0 88 80"
    fill="none"
    {...props}
  >
    <g strokeWidth="4">
      <path d="M41.9 31.1C34 36 18 38 8 30C6 52 18 75 42 75C64 76 80 66 79 52C78 44 73 39 67.5 35.6" />
      <path d="M30 50C34 60 50 60 56 50" />
      <circle cx="56" cy="26" r="15" />
      <path d="M70 21C78 19 85 22 85 26C84 30 77 32 70 30Z" />
      <circle cx="61" cy="21" r="2.2" className="figure-fill" />
    </g>
  </svg>
);

// Drawn on the 72 x 132 artboard grid.
const BotSvg = (props) => (
  <svg
    width={px(72, BOT_SCALE)}
    height={px(132, BOT_SCALE)}
    viewBox="0 0 72 132"
    fill="none"
    {...props}
  >
    <g strokeWidth="4">
      <path d="M28 100L27.4 115L26.8 130H21.8M44 100L44.6 115L45.2 130H50.2" />
      <rect x="20" y="60" width="32" height="40" rx="7" />
      <path d="M20 66L16.5 74L13 82M52 66L55.5 74L59 82M36 60V54" />
      <rect x="13" y="19" width="46" height="34" rx="9" />
      <path d="M36 19V10M27 33V39M45 33V39" />
      <circle cx="36" cy="6.5" r="3" strokeWidth="3" />
    </g>
  </svg>
);

export const TOOL_FIGURES = {
  stickman: {
    artboard: "Stickman",
    size: [72, 160],
    scale: STICKMAN_SCALE,
    body: "capsule",
    walkSpeed: 12,
    Svg: StickmanSvg,
  },
  duck: {
    artboard: "Duck",
    size: [88, 80],
    scale: DUCK_SCALE,
    body: "circle",
    walkSpeed: 6,
    Svg: DuckSvg,
  },
  bot: {
    artboard: "Bot",
    size: [72, 132],
    scale: BOT_SCALE,
    body: "capsule",
    walkSpeed: 10,
    Svg: BotSvg,
  },
};

export const TOOL_FIGURES_SRC = "/rive/figures.riv";
