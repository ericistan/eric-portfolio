// Your own glove. The origin is the middle of the fist. One shadow under the
// fist and the lamp's rim along its top, drawn the same in the Rive glove.
const FIST = "M70 218 C22 160 28 58 98 32 C162 8 252 26 268 98 C280 152 262 192 240 218 Z";
const ARM = "M154 270 Q150 520 110 1500";
const place = ({ side, x, y, rot, scale }) =>
  `translate(${x} ${y}) rotate(${rot}) scale(${side === "right" ? -scale : scale} ${scale}) translate(-155 -130)`;

// The glove's outline in black, a little fuller than the glove, for masks:
// whatever it covers is hidden behind your glove.
export const GloveShape = (props) => (
  <g transform={place(props)} fill="black" stroke="black" strokeWidth="24" strokeLinejoin="round">
    <path d={ARM} fill="none" strokeWidth="140" />
    <path d={FIST} />
    <path d="M236 116 C288 88 322 146 290 188 C272 212 244 212 228 198" />
    <rect x="68" y="216" width="176" height="56" rx="16" />
  </g>
);

const PlayerGlove = (props) => (
  <g
    transform={place(props)}
    fill="none"
    stroke="#1A0D10"
    strokeWidth="10"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={ARM} strokeWidth="120" />
    <path d={ARM} stroke="var(--sp-ink)" strokeWidth="100" />
    <path d="M106 318 L200 344 M104 366 L196 392 M98 414 L192 440 M92 462 L186 488" strokeWidth="6" opacity="0.35" />
    <path d={FIST} fill="var(--sp-blue)" stroke="none" />
    <path d="M70 222 L70 218 C46 189 35.5 149 39.8 113 C56 166 112 202 204 212 L204 222 Z" fill="#173DB0" stroke="none" />
    <path d={FIST} />
    <path d="M236 116 C288 88 322 146 290 188 C272 212 244 212 228 198" fill="var(--sp-blue)" />
    <path d="M78 92 C118 64 190 62 232 88 M66 136 C84 124 100 120 118 120" strokeWidth="7" />
    <path d="M84 56 C100 42 140 30 181 34 C198 36 210 41 218 48" stroke="var(--sp-lamp)" strokeWidth="8" />
    <rect x="68" y="216" width="176" height="56" rx="16" fill="var(--sp-ink)" />
  </g>
);

export default PlayerGlove;
