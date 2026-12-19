// Every pose of the shared skeleton, in a 400 x 560 box. Ported from the Paper
// concept ("Sparring Partner · Rive game concept"). The Rive rig replaces this.

const POSES = {
  // Orthodox, seen from the front: left side (screen right) leads, right glove sits at the chin.
  // turn = chest rotation, twist = hip rotation (positive points his belt to screen right). On a tell the hips turn before the chest.
  // sh = [left, right] shoulder height, heel = [left, right] heel lift, f* third value = foot size.
  stance: { head: [194, 126, -3], neck: [198, 184], hip: [202, 322, 0], gl: [146, 182, 8, 0.98], gr: [264, 198, -10, 1.14], el: [116, 300], er: [300, 320], kl: [130, 416], kr: [272, 428], fl: [124, 496, 0.86], fr: [268, 520, 1.06], turn: -0.35, sh: [0, 4], eye: 'half', look: [0, 0], brow: [4, -12], mouth: 'smirk' },

  jabHead: { head: [190, 130, -5], neck: [198, 186], hip: [212, 326, 3], gl: [144, 186, 8, 0.98], gr: [262, 190, -2, 1.42], el: [114, 304], er: [304, 290], kl: [152, 424], kr: [296, 430], fl: [128, 496, 0.84], fr: [294, 530, 1.24], heel: [16, 0], turn: -0.6, twist: -0.45, sh: [4, -16], eye: 'open', look: [0, 0], brow: [12, -14], mouth: 'flat', front: 'r', ink: ['M262 548 h64', 'M278 562 h32', 'M312 154 q14 14 16 32'] },
  crossHead: { head: [216, 138, 9], neck: [206, 194], hip: [212, 328, 8], gl: [156, 194, 2, 1.34], gr: [270, 192, -16, 1], el: [108, 280], er: [308, 312], kl: [176, 414], kr: [292, 428], fl: [134, 496, 0.84], fr: [272, 520, 1.06], heel: [36, 0], turn: 0.2, twist: 0.9, sh: [-12, 8], eye: 'open', look: [0, 0], brow: [14, -14], mouth: 'grit', front: 'l', marks: ['hip', 'heel'] },
  hookHead: { head: [214, 142, 8], neck: [214, 198], hip: [226, 332, -8], gl: [160, 194, 8, 0.98], gr: [290, 178, -66, 1.16], el: [128, 310], er: [384, 222], kl: [152, 420], kr: [306, 428], heel: [0, 22], fl: [124, 496, 0.86], fr: [276, 520, 1.06], turn: 0.55, twist: -0.85, sh: [-8, 12], eye: 'open', look: [0, 0], brow: [16, -10], mouth: 'grit', ink: ['M384 180 q14 16 12 36', 'M370 166 q6 4 10 9'], marks: ['hip'] },
  // Both uppercuts load from a tall stance with the fist dropped wide by his hip, so a crouch only ever means the body.
  uppercutHead: { head: [178, 130, -11], neck: [188, 188], hip: [194, 324, -10], gl: [62, 372, -164, 1.2], gr: [254, 188, -10, 1.1], el: [84, 252], er: [300, 308], kl: [122, 416], kr: [280, 426], fl: [124, 496, 0.86], fr: [268, 520, 1.06], turn: -0.35, twist: -0.8, sh: [18, -8], eye: 'open', look: [0, 0], brow: [10, -18], mouth: 'grit', ink: ['M18 322 q-12 24 -6 50', 'M2 334 q-6 14 -3 28'], up: 'l' },
  leadUppercutHead: { head: [226, 130, 11], neck: [212, 188], hip: [208, 324, 10], gl: [152, 186, 10, 1], gr: [346, 376, 164, 1.3], el: [108, 304], er: [326, 254], kl: [130, 416], kr: [284, 426], fl: [124, 496, 0.86], fr: [272, 520, 1.06], turn: 0.35, twist: 0.8, sh: [-8, 18], eye: 'open', look: [0, 0], brow: [18, -10], mouth: 'grit', ink: ['M392 324 q12 24 6 50', 'M408 336 q6 14 3 28'], up: 'r' },

  jab: { head: [186, 132, -6], neck: [198, 188], hip: [212, 326, 3], gl: [140, 188, 8, 0.98], gr: [252, 212, 6, 2.4], el: [110, 306], er: [284, 220], kl: [156, 424], kr: [298, 430], fl: [130, 496, 0.84], fr: [298, 532, 1.26], heel: [22, 0], turn: -0.8, twist: -0.6, sh: [6, -18], eye: 'open', look: [2, 2], brow: [14, -14], mouth: 'grit', front: 'r', ink: ['M366 136 l-22 22', 'M392 206 l-28 6', 'M296 88 l-8 20'] },
  punch: { head: [228, 140, 10], neck: [212, 198], hip: [214, 328, 8], gl: [150, 232, -6, 2.5], gr: [284, 194, -14, 1], el: [176, 224], er: [320, 310], kl: [180, 414], kr: [296, 428], fl: [134, 496, 0.84], fr: [276, 520, 1.06], heel: [44, 0], turn: 0.8, twist: 1, sh: [-14, 10], eye: 'open', look: [-3, 2], brow: [16, -16], mouth: 'grit', front: 'l', ink: ['M26 128 l22 24', 'M0 206 l28 8', 'M134 94 l4 20'] },
  hook: { head: [188, 130, -8], neck: [196, 188], hip: [192, 326, 4], gl: [136, 194, 8, 0.98], gr: [204, 204, -88, 2.1], el: [106, 310], er: [372, 190], kl: [118, 420], kr: [236, 432], fl: [118, 496, 0.88], fr: [268, 518, 1.04], heel: [0, 34], turn: -0.8, twist: -1, sh: [8, -10], eye: 'open', look: [0, 2], brow: [16, -12], mouth: 'grit', top: 'r', ink: ['M302 118 q-40 -22 -84 -12', 'M322 138 q-6 -8 -12 -12'] },
  uppercut: { head: [226, 118, 8], neck: [210, 184], hip: [208, 320, 10], gl: [200, 206, 3, 1.7], gr: [282, 194, -14, 1], el: [158, 404], er: [318, 310], kl: [174, 408], kr: [284, 424], fl: [134, 496, 0.84], fr: [272, 520, 1.06], heel: [38, 0], turn: 0.6, twist: 0.95, sh: [-16, 10], eye: 'open', look: [-1, 2], brow: [12, -18], mouth: 'grit', ink: ['M128 206 V150', 'M110 196 V168'], up: 'l' },
  leadUppercut: { head: [178, 118, -8], neck: [192, 184], hip: [196, 320, -8], gl: [122, 194, 14, 0.98], gr: [204, 206, -3, 1.8], el: [88, 310], er: [252, 400], kl: [120, 418], kr: [246, 428], fl: [118, 496, 0.88], fr: [268, 518, 1.04], heel: [0, 34], turn: -0.6, twist: -0.95, sh: [10, -16], eye: 'open', look: [1, 2], brow: [18, -12], mouth: 'grit', top: 'r', ink: ['M276 206 V150', 'M294 196 V168'], up: 'r' },

  open: { head: [262, 156, 20], neck: [238, 220], hip: [196, 338, 12], gl: [60, 226, -57, 1.18], gr: [350, 340, 166, 1], el: [122, 262], er: [326, 280], kl: [116, 420], kr: [270, 430], fl: [108, 498, 0.86], fr: [286, 520, 1.06], eye: 'wide', look: [-6, 2], brow: [-12, 12], mouth: 'ooh', ink: ['M12 186 q-20 26 -16 62', 'M30 170 q-8 5 -12 11'] },
  hit: { head: [258, 128, 30], neck: [222, 198], hip: [192, 330, 8], gl: [62, 182, -50, 1], gr: [362, 252, 70, 1], el: [124, 284], er: [304, 178], kl: [130, 410], kr: [280, 440], fl: [122, 498, 0.86], fr: [262, 520, 1.06], eye: 'shut', look: [4, 0], brow: [-14, 14], mouth: 'wobble', sweat: [[346, 74, 40], [350, 130, 75], [306, 46, 15]] },
  blockLeft: { head: [222, 146, 10], neck: [210, 208], hip: [200, 332, 2], gl: [150, 158, -2, 1.16], gr: [232, 226, -22, 1.1], el: [92, 326], er: [318, 340], kl: [134, 430], kr: [268, 430], fl: [132, 498, 0.86], fr: [276, 520, 1.06], eye: 'open', look: [-4, 0], brow: [16, -12], mouth: 'flat' },
  blockRight: { head: [178, 146, -10], neck: [190, 208], hip: [200, 332, -2], gl: [168, 226, 22, 1.1], gr: [250, 158, 2, 1.16], el: [82, 340], er: [308, 326], kl: [132, 430], kr: [266, 430], fl: [126, 498, 0.86], fr: [270, 520, 1.06], eye: 'open', look: [4, 0], brow: [12, -16], mouth: 'flat' },
  tired: { head: [186, 206, -10], neck: [198, 264], hip: [210, 366, 8], gl: [84, 418, 184, 1], gr: [322, 424, 172, 1], el: [92, 300], er: [316, 306], kl: [132, 444], kr: [290, 440], fl: [138, 500, 0.86], fr: [290, 520, 1.06], eye: 'half', look: [-2, 4], brow: [-14, 14], mouth: 'tongue', sweat: [[106, 176, -30], [262, 168, 30], [98, 226, -60]] },
  taunt: { head: [204, 108, 10], neck: [200, 180], hip: [196, 320, -6], gl: [48, 226, -78, 1], gr: [362, 196, 64, 1], el: [120, 276], er: [300, 284], kl: [150, 420], kr: [276, 414], fl: [130, 498, 0.86], fr: [290, 520, 1.06], eye: 'wink', look: [0, -2], brow: [8, -18], mouth: 'grin', ink: ['M2 168 q-12 14 -12 30', 'M408 136 q10 12 12 28'] },
  down: { flat: true, head: [214, 278, 14], neck: [206, 344], hip: [200, 454, 0], gl: [78, 472, 200, 1], gr: [330, 476, 160, 1], el: [96, 366], er: [320, 372], kl: [120, 474], kr: [280, 474], fl: [50, 512], fr: [354, 512], eye: 'x', look: [0, 0], brow: [-10, 10], mouth: 'wobble', stars: [[132, 204, 1], [214, 166, 1.3], [300, 204, 0.9]] },
};

// A body shot is the same punch from bent knees: everything above the hips sinks and his eyes drop to your ribs.
const sink = (q, d, more = {}) => {
  const y = (a, n) => [a[0], a[1] + n, ...a.slice(2)];
  return { ...q, head: y(q.head, d), neck: y(q.neck, d), hip: y(q.hip, d * 0.82), gl: y(q.gl, d), gr: y(q.gr, d), el: y(q.el, d), er: y(q.er, d), kl: [q.kl[0] - 12, q.kl[1] + 18], kr: [q.kr[0] + 14, q.kr[1] + 14], ink: undefined, look: [q.look[0], 7], ...more };
};
POSES.jabBody = sink(POSES.jabHead, 52, { gr: [262, 258, 2, 1.42], ink: POSES.jabHead.ink.slice(0, 2) });
POSES.crossBody = sink(POSES.crossHead, 52, { gl: [152, 254, -2, 1.34], kl: [172, 440] });
POSES.hookBody = sink(POSES.hookHead, 52, { gr: [312, 280, -62, 1.16], er: [386, 336], ink: ['M392 296 q12 18 8 38', 'M378 282 q6 4 10 9'] });
const crouchedUppercut = { head: [184, 172, -10], neck: [190, 228], hip: [192, 356, -11], gl: [138, 280, 6, 1.06], gr: [254, 226, -10, 1.1], el: [104, 392], er: [296, 344], kl: [112, 432], kr: [298, 438], fl: [124, 496, 0.86], fr: [276, 520, 1.06], turn: -0.35, twist: -0.8, sh: [18, -8], eye: 'open', look: [0, 0], brow: [10, -18], mouth: 'grit', ink: ['M62 246 v34', 'M46 256 v18'], up: 'l' };
POSES.uppercutBody = sink(crouchedUppercut, 34, { gl: [134, 330, 4, 1.06], el: [104, 428], ink: ['M58 292 v34', 'M42 302 v18'] });
POSES.punchBody = sink(POSES.punch, 52, { gl: [150, 316, -6, 2.5], kl: [174, 440], ink: undefined });

// Body throws the concept never drew: the head throw, from bent knees, aimed lower.
const lower = (name, hand) => {
  const q = sink(POSES[name], 52, { ink: undefined });
  const [x, y, ...rest] = q[hand];
  return { ...q, [hand]: [x, y + 44, ...rest] };
};
POSES.jabLow = lower('jab', 'gr');
POSES.hookLow = lower('hook', 'gr');
POSES.uppercutLow = lower('uppercut', 'gl');

// The same upper body facing the other way. The feet keep their stance.
const flipTop = (q) => {
  const x = (a) => [400 - a[0], a[1]];
  const lean = (a) => [...x(a), -a[2]];
  const glove = (a) => [...lean(a), a[3]];
  return {
    ...q,
    head: lean(q.head), neck: x(q.neck), hip: lean(q.hip),
    gl: glove(q.gr), gr: glove(q.gl), el: x(q.er), er: x(q.el),
    look: [-q.look[0], q.look[1]], brow: [-q.brow[1], -q.brow[0]],
    sweat: q.sweat && q.sweat.map(([a, b, d]) => [400 - a, b, -d]), ink: undefined,
  };
};
// Slipping your punch: he ducks to the outside, gloves home, eyes on you.
POSES.dodgeRight = { ...POSES.stance, head: [292, 176, 20], neck: [258, 234], hip: [212, 338, 10], gl: [232, 232, 6, 0.98], gr: [338, 238, 18, 1.1], el: [192, 340], er: [346, 350], kl: [140, 426], kr: [290, 428], turn: 0.3, twist: 0.5, eye: 'open', look: [-5, 0], brow: [10, -14], mouth: 'smirk', ink: ['M196 92 q26 -18 56 -12', 'M186 116 q12 -8 26 -10'] };
POSES.dodgeLeft = { ...flipTop(POSES.dodgeRight), ink: ['M204 92 q-26 -18 -56 -12', 'M214 116 q-12 -8 -26 -10'] };
POSES.openRight = flipTop(POSES.open);
POSES.hitRight = flipTop(POSES.hit);

// Fill in defaults so any two poses can be blended.
for (const q of Object.values(POSES)) {
  q.turn ??= 0;
  q.twist ??= q.turn;
  q.sh ??= [0, 0];
  q.heel ??= [0, 0];
  q.fl = [q.fl[0], q.fl[1], q.fl[2] ?? 1];
  q.fr = [q.fr[0], q.fr[1], q.fr[2] ?? 1];
}

const JOINTS = ['head', 'neck', 'hip', 'gl', 'gr', 'el', 'er', 'kl', 'kr', 'fl', 'fr', 'sh', 'heel', 'look', 'brow'];
const mix = (a, b, t) => a + (b - a) * t;

// Joints blend; faces, motion marks and draw order belong to the pose he is moving into.
export const blendPose = (from, to, t) => {
  if (t >= 1) return to;
  const pose = { ...to, turn: mix(from.turn, to.turn, t), twist: mix(from.twist, to.twist, t) };
  for (const k of JOINTS) pose[k] = to[k].map((v, i) => mix(from[k][i], v, t));
  return pose;
};

export default POSES;
