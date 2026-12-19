// The Paper fighter as a plain SVG. It stands in for the Rive rig while the rules are being tuned.

// One skeleton, five builds. limb = arm and leg thickness, sw = half shoulder width, hw = half hip width.
const CAST = {
  amateur: { skin: '#F2B48C', limb: 21, sw: 42, hw: 32, belly: -5, shorts: '#E3242B', stripe: '#FFFFFF', top: '#F4F1EC', cover: 'tank', boots: '#F4F1EC', hair: '#43241A', head: 'round', size: 1, brow: 7 },
  wall: { skin: '#C98257', limb: 37, sw: 80, hw: 54, belly: 30, shorts: '#1D1B22', stripe: '#F4F1EC', boots: '#1D1B22', hair: '#1D1216', head: 'jaw', size: 1.06, brow: 10, chest: true },
  flash: { skin: '#8C5434', limb: 20, sw: 39, hw: 35, belly: -10, shorts: '#1F9D6B', stripe: '#F4F1EC', top: '#1F9D6B', cover: 'crop', boots: '#F4F1EC', hair: '#1D1216', head: 'round', size: 0.94, brow: 5 },
  oldhand: { skin: '#E9BDA0', limb: 24, sw: 53, hw: 37, belly: 4, shorts: '#6A3FB5', stripe: '#F4F1EC', cover: 'high', boots: '#3A2320', hair: '#E4E0DA', head: 'long', size: 0.98, brow: 10, chest: true },
  roo: { skin: '#C07A45', limb: 24, sw: 38, hw: 46, belly: 10, shorts: '#F4F1EC', stripe: '#E3242B', boots: '#8A5230', hair: '#8A5230', head: 'roo', size: 0.98, brow: 6, cover: 'fur' },
};

const HEADS = {
  round: 'M0 -48 C28 -48 47 -27 47 0 C47 28 27 48 0 48 C-27 48 -47 28 -47 0 C-47 -27 -28 -48 0 -48 Z',
  jaw: 'M0 -50 C28 -50 43 -34 44 -10 L50 18 C51 42 30 54 0 54 C-30 54 -51 42 -50 18 L-44 -10 C-43 -34 -28 -50 0 -50 Z',
  long: 'M0 -52 C26 -52 42 -34 42 -8 L40 20 C38 44 20 54 0 54 C-20 54 -38 44 -40 20 L-42 -8 C-42 -34 -26 -52 0 -52 Z',
  roo: 'M0 -46 C22 -46 36 -30 38 -8 C39 6 46 12 45 28 C44 46 24 54 0 54 C-24 54 -44 46 -45 28 C-46 12 -39 6 -38 -8 C-36 -30 -22 -46 0 -46 Z',
};

const GLOVE = 'M-25 20 C-38 4 -38 -38 -2 -40 C30 -41 38 -18 32 4 C31 11 28 16 25 20 Z';
// The same glove pointed straight at you: all knuckles, with the cuff out of sight behind it.
const FIST = 'M-31 -2 C-32 -28 -16 -38 3 -38 C26 -38 37 -23 35 -1 C34 19 21 29 3 29 C-17 29 -30 18 -31 -2 Z';

// front = lead foot, turned slightly off straight. angle = back foot, turned out further. side = sitting.
const BOOT = {
  front: 'M-14 -34 V-11 C-26 -3 -28 12 -15 12 H11 C20 12 21 1 14 -9 V-34 Z',
  angle: 'M-14 -34 V-13 C-27 -8 -35 12 -20 12 H6 C17 12 18 2 14 -8 V-34 Z',
  side: 'M15 -34 V4 Q15 11 8 11 H-27 Q-34 -6 -13 -10 V-34 Z',
};
const LACES = {
  front: 'M-21 1 Q-6 -10 11 2 M-8 -24 H4 M-9 -16 H3',
  angle: 'M-27 2 Q-16 -8 -2 5 M-10 -24 H2 M-11 -16 H1',
  side: 'M-27 5 H13',
};

// Draws one pose. `ring` (1 to 0) is how much of his opening is left, `impact` the fist that landed,
// `chances` [left, total] is how many punches he's still open for, `low` (0 to 1) drops in the arrow that says he is going to the body.
// `marksOnly` draws just the marks around him (motion ink, sweat, stars, the arrow, the dots, the ring), for when Rive draws his body.
const Boxer = ({ character = 'amateur', pose: p, ring = 0, impact = null, chances = null, low = 0, marksOnly = false }) => {
  const gloves = 'var(--sp-red)';
  const accent = 'var(--sp-gold)';
  const marks = 'var(--sp-ink)';
  const outline = '#1A0D10';
  const c = CAST[character] || CAST.amateur;
  const O = 6;
  const r = (v) => Math.round(v * 10) / 10;
  const rad = (d) => (d * Math.PI) / 180;
  const at = (o, x, y, deg, s = 1) => [
    o[0] + (x * Math.cos(rad(deg)) - y * Math.sin(rad(deg))) * s,
    o[1] + (x * Math.sin(rad(deg)) + y * Math.cos(rad(deg))) * s,
  ];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const wide = c.sw - 30;

  // The spine sets the torso's own axis: x across the shoulders, y down to the hips.
  const spine = Math.hypot(p.hip[0] - p.neck[0], p.hip[1] - p.neck[1]);
  const lean = (Math.atan2(p.hip[1] - p.neck[1], p.hip[0] - p.neck[0]) * 180) / Math.PI - 90;
  const [lx, ly] = p.look;

  const limb = (a, k, b) => {
    const c1 = mix(a, k, 0.74);
    const c2 = mix(b, k, 0.74);
    return `M${r(a[0])} ${r(a[1])} C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${r(b[0])} ${r(b[1])}`;
  };

  // Torso edges as curves. Each shoulder can rise or dip, and turn slides the chest across.
  const H = spine + 8;
  const turn = p.turn || 0;
  const sh = p.sh || [0, 0];
  const half = c.sw * (1 - Math.abs(turn) * 0.08);
  const edge = (k) => {
    const m = k === 'l' ? -1 : 1;
    const y = 16 + sh[k === 'l' ? 0 : 1];
    return [[m * half, y], [m * (half + Math.max(c.belly, -2) * 0.5), H * 0.45], [m * (c.hw + c.belly * 1.5), H * 0.62], [m * c.hw * 0.96, H]];
  };
  const split = (q, t) => {
    const [a, b, d, e] = q;
    const ab = mix(a, b, t), bd = mix(b, d, t), de = mix(d, e, t);
    const abd = mix(ab, bd, t), bde = mix(bd, de, t);
    const m = mix(abd, bde, t);
    return { top: [a, ab, abd, m], low: [m, bde, de, e] };
  };
  const L = edge('l'), R = edge('r');
  const pt = (q) => `${r(q[0])} ${r(q[1])}`;
  const collar = `M${pt(L[0])} Q${r(L[0][0] * 0.9)} ${r(L[0][1] - 14)} -13 -4 L13 -4 Q${r(R[0][0] * 0.9)} ${r(R[0][1] - 14)} ${pt(R[0])}`;
  const upper = (l, q) => `${collar} C${pt(q[1])} ${pt(q[2])} ${pt(q[3])} L${pt(l[3])} C${pt(l[2])} ${pt(l[1])} ${pt(l[0])} Z`;
  const lower = (l, q) => `M${pt(q[0])} C${pt(q[1])} ${pt(q[2])} ${pt(q[3])} L${pt(l[3])} C${pt(l[2])} ${pt(l[1])} ${pt(l[0])} Z`;
  const chest = turn * c.sw * 0.3;
  const belly = (chest + (p.twist ?? turn) * c.hw * 0.5) / 2;

  const shoulder = { l: at(p.neck, -half + c.limb * 0.36, 20 + sh[0], lean), r: at(p.neck, half - c.limb * 0.36, 20 + sh[1], lean) };
  // Turning the hips brings one hip toward you (lower, wider) and takes the other away (higher, tucked in).
  const twist = p.twist ?? turn;
  const hipAt = { l: at(p.hip, -c.hw * (0.54 + twist * 0.08), 28 + twist * 5, p.hip[2]), r: at(p.hip, c.hw * (0.54 - twist * 0.08), 28 - twist * 5, p.hip[2]) };
  const bootSize = Math.min(1.5, Math.max(1.15, c.limb / 21));
  const heel = p.heel || [0, 0];
  const foot = { l: [p.fl[0] - (c.hw - 30) * 0.5, p.fl[1]], r: [p.fr[0] + (c.hw - 30) * 0.5, p.fr[1]] };
  // A lifted heel pivots the boot on its toe, so the ankle has to follow.
  const boots = ['l', 'r'].map((k, i) => {
    // The back foot is further away: smaller, higher on the canvas, on a slightly thinner leg.
    const depth = (k === 'l' ? p.fl[2] : p.fr[2]) || 1;
    const leg = c.limb * 1.08 * Math.min(1, depth + 0.06);
    const z = Math.max(bootSize * depth, (leg + 3) / 28);
    const knee = k === 'l' ? p.kl : p.kr;
    const toe = [foot[k][0], foot[k][1] + 12 * z];
    const tilt = Math.max(-30, Math.min(30, (Math.atan2(knee[0] - toe[0], toe[1] - knee[1]) * 180) / Math.PI));
    const kind = heel[i] ? 'ball' : p.flat ? 'side' : k === 'r' ? 'front' : 'angle';
    const ankle = heel[i] ? at(at(toe, 4, -34, 0, z), 0, -10, tilt, z) : [foot[k][0], foot[k][1] - 24 * z];
    return { k, z, leg, kind, toe, ankle, lift: 4 + heel[i] * 0.2, tilt: tilt * 0.8, flip: k === 'r' && p.flat };
  });
  // Heel up: the toe stays planted, the heel lifts behind it and the shaft follows the shin.
  const ball = (b) => {
    const q = (x, y) => at([4, -34], x, y, b.tilt).map(r).join(' ');
    const h = b.lift;
    return {
      shape: `M${q(-14, -22)} L${q(-14, 2)} C-24 -20 -36 0 -21 0 H-6 C2 0 6 ${r(-h * 0.8)} 14 ${r(-h)} C25 ${r(-h - 1)} ${q(17, 10)} ${q(14, 0)} L${q(14, -22)} Z`,
      laces: `M-27 -8 Q-13 -17 -4 -1 M${q(-7, -12)} L${q(5, -12)} M${q(-8, -4)} L${q(4, -4)}`,
    };
  };
  // Legs are two straight bones with a rounded knee.
  const knees = ['l', 'r'].map((k, i) => {
    const a = hipAt[k], b = boots[i].ankle, q = k === 'l' ? p.kl : p.kr;
    return [0, 1].map((n) => (a[n] + b[n]) * 0.2225 + q[n] * 0.555);
  });
  const toward = (a, b, d) => mix(a, b, d / Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])));
  const legPath = (a, k, b) => {
    const near = toward(k, a, 20), far = toward(k, b, 20);
    return `M${r(a[0])} ${r(a[1])} L${r(near[0])} ${r(near[1])} Q${r(k[0])} ${r(k[1])} ${r(far[0])} ${r(far[1])} L${r(b[0])} ${r(b[1])}`;
  };
  const inFront = (k) => p.front === k;
  const wrist = (g, k) => (inFront(k) ? [g[0], g[1]] : at(g, 0, 36, g[2], g[3]));
  const gloveSize = 1 + Math.max(0, c.limb - 20) * 0.012;

  const tube = (d, width, fill, name) => (
    <g key={name}>
      <path d={d} stroke={outline} strokeWidth={width + O * 2} />
      <path d={d} stroke={fill} strokeWidth={width} />
    </g>
  );

  const arm = (k) => {
    const g = k === 'l' ? p.gl : p.gr;
    const e = k === 'l' ? p.el : p.er;
    const elbow = [e[0] + (k === 'l' ? -1 : 1) * wide * 0.5, e[1]];
    const inner = k === 'l' ? 1 : -1;
    const s = shoulder[k];
    return (
      <g key={k}>
        {tube(limb(s, elbow, wrist(g, k)), c.limb, c.skin, 'Arm')}
        {c.cover !== 'tank' && c.cover !== 'crop' && (
          <path d={`M${r(s[0])} ${r(s[1])} L${at(s, inner * c.limb * 0.62, 2, lean).map(r).join(' ')}`} stroke={c.skin} strokeWidth={c.limb * 0.8} />
        )}
      </g>
    );
  };

  // Thumbs face inward when the fists are up, and outward on an uppercut because his palm faces him.
  const glove = (k) => {
    const g = k === 'l' ? p.gl : p.gr;
    const hanging = Math.abs(g[2]) > 120;
    const flip = hanging || p.up === k ? k === 'r' : k === 'l';
    const z = g[3] * gloveSize;
    const w = O / z;
    return (
      <g key={k} transform={`translate(${g[0]} ${g[1]}) rotate(${g[2]}) scale(${flip ? -z : z} ${z})`}>
        {!inFront(k) && <rect x="-21" y="18" width="43" height="21" rx="6" fill="#F4F1EC" stroke={outline} strokeWidth={w} />}
        <path d={inFront(k) ? FIST : GLOVE} fill={gloves} stroke={outline} strokeWidth={w} />
        <path d={inFront(k) ? 'M-12 23 C-28 30 -43 16 -40 1 C-37 -11 -22 -11 -17 -1 C-15 4 -14 8 -8 11' : 'M-27 12 C-45 6 -45 -19 -29 -21 C-17 -22 -13 -10 -18 1'} fill={gloves} stroke={outline} strokeWidth={w} />
        {inFront(k) ? (
          <>
            <path d="M-13 -11 C-3 -18 15 -18 25 -9" stroke={outline} strokeWidth={w} />
            <path d="M2 -29 C11 -30 19 -26 24 -20" stroke="#FFFFFF" strokeWidth={w * 0.9} opacity="0.75" />
          </>
        ) : (
          <path d="M6 -28 C15 -27 21 -21 22 -13" stroke="#FFFFFF" strokeWidth={w * 0.9} opacity="0.75" />
        )}
      </g>
    );
  };

  const eye = (x, which) => {
    const kind = p.eye === 'wink' ? (which === 'l' ? 'shut' : 'open') : p.eye;
    if (kind === 'shut') return <path key={which} d={`M${x - 9} 0 Q${x} -9 ${x + 9} 0`} />;
    if (kind === 'x') return <path key={which} d={`M${x - 7} -8 l14 14 M${x + 7} -8 l-14 14`} />;
    const tall = kind === 'wide' ? 13 : kind === 'half' ? 8 : 10;
    return (
      <g key={which}>
        <ellipse cx={x} cy="-2" rx={kind === 'wide' ? 12 : 11} ry={tall} fill="#FFFFFF" strokeWidth="4" />
        <circle cx={x + lx * 0.8} cy={-2 + Math.max(-4, Math.min(4, ly * 0.7))} r={kind === 'wide' ? 4 : 5} fill={outline} stroke="none" />
        {kind === 'half' && <path d={`M${x - 11} -6 H${x + 11}`} strokeWidth="6" />}
      </g>
    );
  };

  const brow = (x, deg) => (
    <path d="M-11 0 H11" transform={`translate(${x + lx * 0.5} ${-20 + ly * 0.4}) rotate(${deg})`} stroke={character === 'oldhand' ? '#9C938A' : outline} strokeWidth={c.brow} />
  );

  const mouths = {
    smirk: <path d="M-10 26 Q6 32 18 18" />,
    grin: <path d="M-20 18 Q0 25 22 16 Q19 41 1 41 Q-16 41 -20 18 Z" fill="#FFFFFF" />,
    ooh: <ellipse cx="-2" cy="29" rx="8" ry="9" fill="#6B1420" />,
    grit: <path d="M-16 20 H16 V32 H-16 Z M-5 20 V32 M6 20 V32" fill="#FFFFFF" strokeWidth="4" />,
    wobble: <path d="M-17 28 q5.500 -8 11 0 t11 0 t11 0" />,
    tongue: (
      <g>
        <path d="M-3 26 V36 Q4 45 11 36 V24" fill="#E8606A" strokeWidth="4" />
        <path d="M-16 23 Q0 30 16 22" />
      </g>
    ),
    flat: <path d="M-12 27 H12" />,
  };

  const burst = (cx, cy, n, a, b) => {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const q = (Math.PI * i) / n - 0.3;
      const d = i % 2 ? b : a * (i % 4 ? 0.78 : 1);
      pts.push(`${r(cx + Math.cos(q) * d)},${r(cy + Math.sin(q) * d)}`);
    }
    return pts.join(' ');
  };

  const line = { stroke: outline, strokeWidth: O };
  const ears = character !== 'roo' && (
    <g {...line}>
      <path d="M-42 -6 C-60 -14 -62 16 -43 16 Z" fill={c.skin} />
      <path d="M42 -6 C60 -14 62 16 43 16 Z" fill={c.skin} />
    </g>
  );

  const behindHead = {
    flash: (
      <g {...line}>
        <path d="M30 -38 C62 -46 78 -22 72 4 C70 22 82 30 78 52 C64 48 54 34 54 14 C54 -6 46 -18 26 -20 Z" fill={c.hair} />
        <path d="M56 8 L73 2" stroke={c.stripe} strokeWidth="7" />
      </g>
    ),
    roo: (
      <g {...line}>
        {[-1, 1].map((s) => (
          <g key={s} transform={`translate(${s * 22} -34) rotate(${s * 16}) scale(${s} 1)`}>
            <path d="M-12 8 C-24 -24 -12 -62 4 -72 C22 -54 24 -18 12 8 Z" fill={c.skin} />
            <path d="M-3 -4 C-10 -24 -4 -44 4 -52 C12 -40 12 -20 6 -4 Z" fill="#F3CDB0" stroke="none" />
          </g>
        ))}
      </g>
    ),
  }[character];

  const onHead = {
    amateur: <path d="M-47 -16 C-60 -62 -16 -88 18 -75 C32 -84 54 -72 45 -60 C58 -52 56 -34 46 -18 C42 -30 34 -36 26 -38 C12 -32 -10 -34 -22 -38 C-34 -34 -40 -28 -47 -16 Z" fill={c.hair} {...line} />,
    wall: (
      <g>
        <path d="M0 14 C10 6 26 10 38 26 C28 30 10 30 0 22 C-10 30 -28 30 -38 26 C-26 10 -10 6 0 14 Z" fill={c.hair} {...line} strokeWidth="4" />
        <path d="M-20 -42 C-12 -46 -6 -47 2 -46" stroke="#FFFFFF" strokeWidth="5" opacity="0.5" />
      </g>
    ),
    flash: (
      <g>
        <path d="M-46 -14 C-52 -44 -30 -60 0 -60 C30 -60 52 -44 46 -14 C30 -30 -30 -30 -46 -14 Z" fill={c.hair} {...line} />
        <path d="M-46 -18 C-28 -34 28 -34 46 -18" stroke={outline} strokeWidth="17" strokeLinecap="butt" />
        <path d="M-45 -18 C-28 -34 28 -34 45 -18" stroke={c.stripe} strokeWidth="8" strokeLinecap="butt" />
      </g>
    ),
    oldhand: (
      <g>
        <path d="M-43 -14 C-56 -22 -56 -42 -40 -42 C-36 -34 -38 -26 -40 -14 Z M43 -14 C56 -22 56 -42 40 -42 C36 -34 38 -26 40 -14 Z" fill={c.hair} {...line} />
        <path d="M-42 -2 C-38 16 -32 25 -24 25 C-14 14 14 14 24 25 C32 25 38 16 42 -2 C46 44 26 72 0 72 C-26 72 -46 44 -42 -2 Z" fill={c.hair} {...line} />
        <path d="M-15 27 H15 Q17 43 0 43 Q-17 43 -15 27 Z" fill={c.skin} stroke="none" />
      </g>
    ),
    roo: (
      <g>
        <ellipse cx="0" cy="26" rx="33" ry="22" fill="#F3DCC4" stroke="none" />
        <path d="M-11 8 Q0 2 11 8 Q10 18 0 19 Q-10 18 -11 8 Z" fill={outline} stroke="none" />
      </g>
    ),
  }[character];

  const nose = character !== 'roo' && (
    <path d={character === 'wall' ? 'M-9 8 Q-12 17 0 17 Q12 17 9 8' : 'M-5 11 Q1 17 7 10'} strokeWidth="5" fill={character === 'wall' ? c.skin : 'none'} />
  );

  // Each leg of the shorts wraps its own thigh, so the hem always sits square to the leg.
  const W = c.hw + 3;
  const waist = (x, y) => at(p.hip, x, y, p.hip[2]);
  const hem = ['l', 'r'].map((k, i) => {
    const side = k === 'l' ? -1 : 1;
    const h = hipAt[k], n = knees[i];
    const d = Math.hypot(n[0] - h[0], n[1] - h[1]) || 1;
    const u = [(n[0] - h[0]) / d, (n[1] - h[1]) / d];
    const out = [u[1] * side, -u[0] * side];
    const mid = [h[0] + u[0] * Math.min(46, d * 0.8), h[1] + u[1] * Math.min(46, d * 0.8)];
    const w = c.limb / 2 + 13;
    return { u, out: [mid[0] + out[0] * (p.flat ? w - 6 : w), mid[1] + out[1] * (p.flat ? w - 6 : w)], in: [mid[0] - out[0] * w * 0.9, mid[1] - out[1] * w * 0.9] };
  });
  const crotch = waist(twist * W * 0.42, 46);
  const near = twist > 0 ? 0 : 1;
  const roll = Math.abs(twist);
  // Drops straight from the waist, then turns to follow the thigh.
  const seam = (i, inset, stop) => {
    const x = (i ? 1 : -1) * (W - inset);
    const end = toward(hem[i].out, hem[i].in, inset);
    const back = (d) => [end[0] - hem[i].u[0] * d, end[1] - hem[i].u[1] * d];
    return { top: waist(x, p.flat ? 3 : 12), c1: waist(x * 1.08, p.flat ? 4 : 26), c2: back(p.flat ? 8 : 22), end: back(stop) };
  };
  const sl = seam(0, 0, 0), sr = seam(1, 0, 0);
  // The near stripe slides round to the front, the far one goes out of sight.
  const inset = 8 + roll * W * 0.5;
  const ns = near ? sr : sl, nt = seam(near, inset, 0);
  const stripes = roll < 0.15 ? [seam(0, 8, 4), seam(1, 8, 4)] : [seam(near, inset, 4)];
  const belt = twist * W * 0.62;
  const shorts = (
    <g key="shorts" {...line}>
      <path d={`M${pt(sl.top)} C${pt(sl.c1)} ${pt(sl.c2)} ${pt(sl.end)} L${pt(hem[0].in)} L${pt(crotch)} L${pt(hem[1].in)} L${pt(sr.end)} C${pt(sr.c2)} ${pt(sr.c1)} ${pt(sr.top)} Z`} fill={c.shorts} />
      {roll >= 0.15 && <path d={`M${pt(ns.top)} C${pt(ns.c1)} ${pt(ns.c2)} ${pt(ns.end)} L${pt(nt.end)} C${pt(nt.c2)} ${pt(nt.c1)} ${pt(nt.top)} Z`} fill={outline} stroke="none" opacity="0.28" />}
      {!p.flat && <path d={stripes.map((t) => `M${pt(t.top)} C${pt(t.c1)} ${pt(t.c2)} ${pt(t.end)}`).join(' ')} stroke={c.stripe} strokeWidth="6" strokeLinecap="butt" />}
      {!p.flat && <path d={`M${pt(crotch)} Q${pt(waist(belt * 0.9, 34))} ${pt(waist(belt, 24))}`} strokeWidth="4" />}
      <path d={`M${pt(waist(-W, -2))} Q${pt(waist(0, 4))} ${pt(waist(W, -2))} L${pt(waist(W, 13))} Q${pt(waist(0, 19))} ${pt(waist(-W, 13))} Z`} fill={c.stripe} strokeWidth="5" />
      <rect x={r(-11 + roll * 3)} y="-5" width={r(22 - roll * 6)} height="24" rx="5" transform={`translate(${pt(waist(belt, 2 - roll))}) rotate(${p.hip[2] - twist * 4})`} fill={c.shorts} strokeWidth="5" />
    </g>
  );

  // Motion marks for a turning hip and a lifting back heel sit off each fighter's own body.
  const hipX = (near ? 1 : -1), hipMark = waist(hipX * (W + 18), 2), heelMark = [foot.l[0] - 33 * boots[0].z, foot.l[1] - 18 * boots[0].z];
  const has = (m) => (p.marks || []).includes(m);
  const ink = [
    ...(p.ink || []),
    ...(has('hip') ? [`M${pt(hipMark)} q${hipX * 13} 15 ${hipX * 11} 35`, `M${pt([hipMark[0] + hipX * 17, hipMark[1] + 7])} q${hipX * 6} 9 ${hipX * 6} 19`] : []),
    ...(has('heel') ? [`M${pt(heelMark)} q-8 -20 2 -38`, `M${pt([heelMark[0] - 16, heelMark[1] - 6])} q-5 -14 0 -26`] : []),
  ];

  // A point 14 up the neck from its base, so the skin patch over the collar runs along the neck and never pokes past its outline.
  const neckBase = [p.neck[0], p.neck[1] + 4], neckMid = mix(p.neck, p.head, 0.5);
  const neckUp = mix(neckBase, neckMid, Math.min(1, 14 / Math.hypot(neckMid[0] - neckBase[0], neckMid[1] - neckBase[1])));

  const torso = (
    <g key="torso" transform={`translate(${p.neck[0]} ${p.neck[1]}) rotate(${r(lean)})`} {...line}>
      <path d={upper(L, R)} fill={c.cover === 'tank' ? c.top : c.skin} />
      {c.cover === 'tank' && <path d={`M${r(-half * 0.62)} ${r(sh[0] * 0.7)} Q${r(chest)} 58 ${r(half * 0.62)} ${r(sh[1] * 0.7)} L12 -6 H-12 Z`} fill={c.skin} />}
      {c.cover === 'crop' && <path d={upper(split(L, 0.46).top, split(R, 0.46).top)} fill={c.top} />}
      {c.cover === 'crop' && <path d={`M${r(-half * 0.62)} ${r(sh[0] * 0.7)} Q${r(chest)} 44 ${r(half * 0.62)} ${r(sh[1] * 0.7)} L12 -6 H-12 Z`} fill={c.skin} />}
      {c.cover === 'crop' && <path d={`M${r(belly)} ${r(H * 0.66)} v8`} strokeWidth="5" />}
      {c.cover === 'fur' && <ellipse cx={r(chest * 0.8)} cy={r(H * 0.6)} rx={c.hw * 0.66} ry={r(H * 0.4)} fill="#F3DCC4" stroke="none" />}
      {c.chest && <path transform={`translate(${r(chest * 0.8)} 0)`} d={`M${r(-c.sw * 0.56)} ${r(H * 0.36 + sh[0] * 0.5)} Q${r(-c.sw * 0.3)} ${r(H * 0.46)} -4 ${r(H * 0.37)} M4 ${r(H * 0.37)} Q${r(c.sw * 0.3)} ${r(H * 0.46)} ${r(c.sw * 0.56)} ${r(H * 0.36 + sh[1] * 0.5)}`} strokeWidth="5" />}
      {character === 'wall' && <path d={`M${r(belly - 5)} ${r(H * 0.76)} q5 5 10 0`} strokeWidth="5" />}
      {c.cover === 'high' && <path d={lower(split(L, 0.66).low, split(R, 0.66).low)} fill={c.shorts} />}
    </g>
  );

  return (
    <g fill="none" stroke={outline} strokeWidth={O} strokeLinecap="round" strokeLinejoin="round">
      {!marksOnly && (
        <>
          <ellipse cx="204" cy="522" rx={(p.flat ? 190 : 128) + wide * 0.8} ry="18" fill={outline} stroke="none" opacity="0.35" />
          {character === 'roo' && tube(`M${p.hip[0]} ${p.hip[1] + 24} C${p.hip[0] + 60} ${p.hip[1] + 70} ${p.hip[0] + 90} 528 ${p.hip[0] + 168} 506`, 26, c.skin, 'Tail')}
          <g>
            {tube(legPath(hipAt.l, knees[0], boots[0].ankle), boots[0].leg, c.skin, 'Left leg')}
            {tube(legPath(hipAt.r, knees[1], boots[1].ankle), boots[1].leg, c.skin, 'Right leg')}
            {boots.map((b) => (
              <g key={b.k} strokeWidth={O / b.z} transform={b.kind === 'ball' ? `translate(${r(b.toe[0])} ${r(b.toe[1])}) scale(${r(b.z * 100) / 100})` : `translate(${r(foot[b.k][0])} ${r(foot[b.k][1])}) scale(${b.flip ? -b.z : b.z} ${b.z})`}>
                <path d={b.kind === 'ball' ? ball(b).shape : BOOT[b.kind]} fill={c.boots} stroke={outline} />
                <path d={b.kind === 'ball' ? ball(b).laces : LACES[b.kind]} stroke={outline} strokeWidth={3 / b.z} />
              </g>
            ))}
          </g>
          {/* The neck sits behind the top, so its outline stops at the collar; the patch carries the skin over the collar line into the neckline. */}
          {tube(`M${p.neck[0]} ${p.neck[1] + 4} L${r(mix(p.neck, p.head, 0.5)[0])} ${r(mix(p.neck, p.head, 0.5)[1])}`, c.limb * 1.05, c.skin, 'Neck')}
          {[torso, shorts]}
          <path d={`M${neckUp.map(r).join(' ')} L${neckBase.map(r).join(' ')}`} stroke={c.skin} strokeWidth={c.limb * 1.05} />
          {arm('l')}
          {arm('r')}
          {impact && <polygon points={burst(p.head[0] + (impact === 'left' ? -58 : 58), p.head[1] + 4, 9, 98, 46)} fill={accent} />}
          <g transform={`translate(${p.head[0]} ${p.head[1]}) rotate(${p.head[2]}) scale(${c.size})`}>
            {behindHead}
            {ears}
            <path d={HEADS[c.head]} fill={c.skin} {...line} />
            {onHead}
            <g strokeWidth="6" transform={`translate(${lx * 0.6} ${2 + Math.max(-3, Math.min(3, ly * 0.5))})`}>
              {eye(-17, 'l')}
              {eye(17, 'r')}
              {brow(-17, p.brow[0])}
              {brow(17, p.brow[1])}
              {nose}
              <g transform={character === 'wall' ? 'translate(0 12) scale(0.8)' : character === 'roo' ? 'translate(0 6) scale(0.85)' : character === 'oldhand' ? 'translate(0 9) scale(0.8)' : undefined}>{mouths[p.mouth]}</g>
            </g>
          </g>
          {p.front === 'r' || p.top === 'r' ? [glove('l'), glove('r')] : [glove('r'), glove('l')]}
        </>
      )}
      {ink.length > 0 && (
        <g stroke={marks} strokeWidth="7">
          {ink.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      )}
      {p.sweat && (
        <g fill="#9FD4F5" strokeWidth="4">
          {p.sweat.map((s) => (
            <path key={s.join()} d="M0 -13 C7 -2 8 3 8 6 A8 8 0 0 1 -8 6 C-8 3 -7 -2 0 -13 Z" transform={`translate(${s[0]} ${s[1]}) rotate(${s[2] + 180})`} />
          ))}
        </g>
      )}
      {p.stars && (
        <g>
          {p.stars.map((s) => (
            <path key={s.join()} d="M0 -13 L4 -4 L13 -4 L6 3 L9 13 L0 7 L-9 13 L-6 3 L-13 -4 L-4 -4 Z" fill={marks} stroke="none" transform={`translate(${s[0]} ${s[1]}) scale(${s[2]})`} />
          ))}
        </g>
      )}
      {low > 0 && (
        <path
          d="M-11 -50 H11 V-26 H29 L0 4 L-29 -26 H-11 Z"
          fill={marks}
          opacity={low}
          transform={`translate(${r(p.head[0])} ${r(p.head[1] - 92 - (1 - low) * 26)})`}
        />
      )}
      {chances && (
        <g transform={`translate(${r(p.head[0])} ${r(p.head[1] - 124)})`} strokeWidth="4">
          {Array.from({ length: chances[1] }, (_, i) => (
            <circle key={i} cx={(i - (chances[1] - 1) / 2) * 30} r="10" fill={i < chances[0] ? accent : outline} stroke={accent} />
          ))}
        </g>
      )}
      {ring > 0 && (
        <g stroke={accent} strokeWidth="9" transform={`translate(${p.head[0]} ${p.head[1] - 6}) scale(${0.62 + ring * 0.38})`}>
          <circle r="92" strokeDasharray="100 44.5" strokeDashoffset="50" />
        </g>
      )}
    </g>
  );
};

export default Boxer;
