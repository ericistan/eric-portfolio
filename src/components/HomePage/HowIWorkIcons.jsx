import { useId } from "react";

// Animated icons for the How I work steps. Each icon is drawn in its rest
// frame; the sequence lives in index.css under `.step-icon`. It plays while
// HowIWorkSection has the card marked data-active (mouse hover, or the card
// nearest the middle on touch), and only with motion allowed. See the
// "How I work · Rive icons" board in the Paper file for the frame breakdown.

const MUTED = "var(--color-accent)";
const RULE = "var(--color-rule-strong)";

const Svg = ({ children, ...props }) => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 48 48"
    fill="none"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    {children}
  </svg>
);

// Explore: the needle hunts for north while water rises and sloshes inside
// the dial. It lands on north as the dial fills, then north keeps pulsing.
// Two wave periods (24px each) so the surface can drift seamlessly.
const WAVE =
  "M-24 8 q6 -2.5 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 V60 H-24 Z";

export const CompassIcon = () => {
  // useId can contain characters that break url(#id) references.
  const clipId = `compass-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <Svg className="step-icon icon-compass">
      <defs>
        <clipPath id={clipId}>
          <circle cx="24" cy="24" r="16.25" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <g className="water">
          <g className="water-tilt">
            <path className="water-surface" d={WAVE} />
          </g>
        </g>
      </g>
      <circle cx="24" cy="24" r="17" stroke={MUTED} />
      <path d="M24 40.5v3M4.5 24h3M40.5 24h3" stroke={RULE} />
      <path className="north-tick" d="M24 4.5v3" />
      <g className="needle">
        <path className="needle-north" d="M24 12 L27.5 24 L20.5 24 Z" />
        <path
          className="needle-south"
          d="M24 36 L27.5 24 L20.5 24 Z"
          stroke={MUTED}
        />
      </g>
      <circle className="needle-pin" cx="24" cy="24" r="1.5" fill={MUTED} />
    </Svg>
  );
};

// Systemise: loose squares snap into a grid, a scan line passes, blocks fill,
// then the colours keep turning clockwise.
const GRID = [
  { x: 10.5, y: 10.5, fill: "var(--color-mint)" },
  { x: 26.5, y: 10.5, fill: "var(--color-text-primary)" },
  { x: 10.5, y: 26.5, fill: "var(--color-border-strong)" },
  { x: 26.5, y: 26.5, fill: "var(--color-accent)" },
];

export const GridIcon = () => (
  <Svg className="step-icon icon-grid">
    {GRID.map((cell, i) => (
      <rect
        key={i}
        className={`cell cell-${i + 1}`}
        x={cell.x}
        y={cell.y}
        width="11"
        height="11"
        rx="2"
        stroke={MUTED}
        style={{ "--cell-fill": cell.fill }}
      />
    ))}
    <path className="scan" d="M7 24h34" />
  </Svg>
);

// Build: the planner lights up, then branches out to three workers.
const BRANCHES = "M24 16.5v5.5M12 33.5V22h24v11.5M24 22v11.5";

export const BranchIcon = () => (
  <Svg className="step-icon icon-branch">
    <path d={BRANCHES} stroke={RULE} />
    <path className="branches" d={BRANCHES} pathLength="1" />
    <circle className="planner" cx="24" cy="11" r="5.5" stroke={MUTED} />
    {[12, 24, 36].map((cx, i) => (
      <circle
        key={cx}
        className={`worker worker-${i + 1}`}
        cx={cx}
        cy="37"
        r="3.5"
        stroke={MUTED}
      />
    ))}
  </Svg>
);

// Check: a magnifier reads across the lines and they turn mint behind it,
// then keeps circling slowly over them.
const LINES = ["M8 15h32", "M8 24h26", "M8 33h30"];

export const MagnifierIcon = () => (
  <Svg className="step-icon icon-magnifier">
    {LINES.map((d) => (
      <path key={d} d={d} stroke="var(--color-border-strong)" />
    ))}
    {LINES.map((d) => (
      <path key={`${d}-read`} className="read" d={d} pathLength="1" />
    ))}
    <g className="lens">
      <g className="lens-orbit">
        <circle cx="13" cy="22" r="6" fill="var(--color-background-primary)" />
        <path d="M17.5 26.5l4 4" />
      </g>
    </g>
  </Svg>
);
