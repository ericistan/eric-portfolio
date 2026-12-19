// Living hatch: redraws the frame-stack hatch on a canvas and lets sea life
// swim through it. Creatures are drawn by brightening the hatch lines inside
// their silhouettes, so the background itself comes alive.
// Decided from the /proto/living-hatch prototype, Dec 2026.

// Must match the frame-stack hatch in index.css.
const D = 9 * Math.SQRT2; // x+y spacing for 9px perpendicular spacing
const BG_RGB = [0x04, 0x0d, 0x12]; // --color-background-primary
const LINE = [0x12, 0x28, 0x2a];
const ACCENT = [0x93, 0xb1, 0xa6]; // --color-accent

const GLOW = 0.55;
const SCALE = 0.8;
const SCHOOL_SIZE = 6;
const SNOW = 45;
// Keep out of the way: nothing arrives in the first seconds (the school first,
// then everyone else staggered after it), and new arrivals wait until the
// visitor has stopped scrolling for a moment.
const START_DELAY = 8;
const QUIET = 4.5;

// Bioluminescent hues each creature emits when clicked.
const HUES = {
  jelly: [0xd6, 0xa4, 0xff],
  sfish: [0x5e, 0xf2, 0xb8],
  shark: [0x7f, 0xc8, 0xf8],
  whale: [0x8f, 0xa8, 0xff],
  turtle: [0xf0, 0xc6, 0x74],
};
const PALETTE = [ACCENT, ...Object.values(HUES)];
const HUE_INDEX = Object.fromEntries(Object.keys(HUES).map((k, i) => [k, i + 1]));

const TILE = 48;
const STEP = 4;
const LEVELS = 12;
const BLEND = 6; // steps between a creature's hue and the resting accent
const FILL = 0.42;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rgb = (a, b, t) =>
  `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(
    a[2] + (b[2] - a[2]) * t,
  )})`;

/* ---------- silhouettes as signed distances (negative = inside) ---------- */
// u runs forward along the body, v runs down toward the belly.

function sdTri(px, py, ax, ay, bx, by, cx, cy) {
  const ox = Math.max(Math.min(ax, bx, cx) - px, px - Math.max(ax, bx, cx), 0);
  const oy = Math.max(Math.min(ay, by, cy) - py, py - Math.max(ay, by, cy), 0);
  if (ox > 2 || oy > 2) return Math.max(ox, oy);
  const e0x = bx - ax, e0y = by - ay, e1x = cx - bx, e1y = cy - by, e2x = ax - cx, e2y = ay - cy;
  const v0x = px - ax, v0y = py - ay, v1x = px - bx, v1y = py - by, v2x = px - cx, v2y = py - cy;
  const h0 = clamp((v0x * e0x + v0y * e0y) / (e0x * e0x + e0y * e0y), 0, 1);
  const h1 = clamp((v1x * e1x + v1y * e1y) / (e1x * e1x + e1y * e1y), 0, 1);
  const h2 = clamp((v2x * e2x + v2y * e2y) / (e2x * e2x + e2y * e2y), 0, 1);
  const q0x = v0x - e0x * h0, q0y = v0y - e0y * h0;
  const q1x = v1x - e1x * h1, q1y = v1y - e1y * h1;
  const q2x = v2x - e2x * h2, q2y = v2y - e2y * h2;
  const s = Math.sign(e0x * e2y - e0y * e2x);
  const dd = Math.min(q0x * q0x + q0y * q0y, q1x * q1x + q1y * q1y, q2x * q2x + q2y * q2y);
  const sg = Math.min(s * (v0x * e0y - v0y * e0x), s * (v1x * e1y - v1y * e1x), s * (v2x * e2y - v2y * e2x));
  return -Math.sqrt(dd) * Math.sign(sg);
}

const sdEllipse = (u, v, a, b) => (Math.sqrt((u / a) ** 2 + (v / b) ** 2) - 1) * Math.min(a, b);

// Tapered body: tail at u=-L/2, nose at u=+L/2, half-thickness T*L at its widest.
function sdProfile(u, v, L, T, a, b, cv) {
  const s = u / L + 0.5;
  if (s <= 0 || s >= 1) return Math.hypot(Math.abs(u) - L / 2, v - cv);
  const lb = Math.abs(v - cv) - T * L;
  if (lb > 2) return lb;
  const pk = a / (a + b);
  const norm = Math.pow(pk, a) * Math.pow(1 - pk, b);
  return Math.abs(v - cv) - (T * L * Math.pow(s, a) * Math.pow(1 - s, b)) / norm;
}

const hole = (d, u, v, cu, cv, r) => Math.max(d, r - Math.hypot(u - cu, v - cv));

function sdWhale(u, v, L, ph, kick) {
  const amp = 0.09 + 0.08 * kick;
  const tailBend = (x) => amp * L * Math.sin(ph) * clamp((-x / L - 0.05) / 0.45, 0, 1) ** 2;
  const cv = tailBend(u) - 0.02 * L * Math.sin(Math.PI * clamp(u / L + 0.5, 0, 1));
  let d = sdProfile(u, v, L, 0.12, 1.1, 0.35, cv);
  const ut = -0.5 * L;
  const vt = tailBend(ut);
  const tilt = 0.07 * L * Math.cos(ph);
  d = Math.min(
    d,
    sdTri(u, v, ut + 0.05 * L, vt - 0.014 * L, ut + 0.05 * L, vt + 0.014 * L, ut - 0.13 * L, vt - 0.05 * L + tilt),
    sdTri(u, v, ut + 0.05 * L, vt - 0.014 * L, ut + 0.05 * L, vt + 0.014 * L, ut - 0.13 * L, vt + 0.05 * L + tilt),
    sdTri(u, v, 0.21 * L, 0.06 * L, 0.12 * L, 0.09 * L, -0.1 * L + 0.03 * L * Math.sin(ph * 0.5), 0.27 * L),
    sdTri(u, v, -0.17 * L, -0.06 * L, -0.27 * L, -0.05 * L, -0.25 * L, -0.1 * L),
  );
  return hole(d, u, v, 0.33 * L, 0.02 * L, Math.max(2, 0.009 * L));
}

function sdShark(u, v, L, ph) {
  let d = sdProfile(u, v, L, 0.1, 1.5, 0.75, 0);
  const sway = 0.03 * L * Math.sin(ph);
  d = Math.min(
    d,
    sdTri(u, v, 0.1 * L, -0.08 * L, -0.08 * L, -0.07 * L, -0.06 * L, -0.27 * L),
    sdTri(u, v, 0.18 * L, 0.06 * L, 0.06 * L, 0.07 * L, -0.03 * L, 0.24 * L),
    sdTri(u, v, -0.43 * L, -0.015 * L, -0.5 * L, 0.02 * L, -0.64 * L + sway, -0.25 * L),
    sdTri(u, v, -0.43 * L, 0.01 * L, -0.5 * L, -0.01 * L, -0.6 * L + sway, 0.14 * L),
    sdTri(u, v, -0.28 * L, -0.035 * L, -0.33 * L, -0.03 * L, -0.34 * L, -0.08 * L),
  );
  return hole(d, u, v, 0.36 * L, -0.025 * L, Math.max(1.8, 0.012 * L));
}

function sdSideFish(u, v, L, ph) {
  let d = sdProfile(u, v, L, 0.16, 0.9, 0.6, 0);
  const wag = 0.04 * L * Math.sin(ph);
  d = Math.min(
    d,
    sdTri(u, v, -0.38 * L, -0.03 * L, -0.46 * L, 0.02 * L, -0.66 * L + wag, -0.17 * L),
    sdTri(u, v, -0.38 * L, 0.03 * L, -0.46 * L, -0.02 * L, -0.66 * L + wag, 0.17 * L),
    sdTri(u, v, 0.12 * L, -0.12 * L, -0.22 * L, -0.09 * L, -0.12 * L, -0.25 * L),
  );
  return hole(d, u, v, 0.3 * L, -0.03 * L, 0.05 * L);
}

function sdTurtle(u, v, L, ph) {
  let d = Math.max(sdEllipse(u, v - 0.04 * L, 0.36 * L, 0.22 * L), v - 0.07 * L);
  d = Math.min(d, sdEllipse(u - 0.47 * L, v - 0.03 * L, 0.11 * L, 0.065 * L));
  d = Math.min(d, sdTri(u, v, 0.3 * L, 0, 0.3 * L, 0.07 * L, 0.42 * L, 0.03 * L));
  const a = 0.55 + 0.55 * Math.sin(ph);
  d = Math.min(
    d,
    sdTri(u, v, 0.2 * L, 0.04 * L, 0.06 * L, 0.08 * L, 0.1 * L - Math.cos(a) * 0.44 * L, 0.06 * L + Math.sin(a) * 0.44 * L),
  );
  const b = 0.3 + 0.3 * Math.sin(ph + 1.5);
  d = Math.min(
    d,
    sdTri(u, v, -0.24 * L, 0.05 * L, -0.33 * L, 0.05 * L, -0.33 * L - Math.cos(b) * 0.16 * L, 0.06 * L + Math.sin(b) * 0.16 * L),
  );
  // a dark seam inside the shell reads as a carapace
  const seam = Math.abs(sdEllipse(u, v - 0.04 * L, 0.27 * L, 0.15 * L));
  if (d < -1 && seam < 0.9 && v < 0.05 * L) d = 2;
  return d;
}

function sdJelly(x, y, L, ph) {
  const k = 0.5 + 0.5 * Math.sin(ph);
  const w = 0.42 * L * (1 - 0.14 * k);
  const h = 0.32 * L * (1 + 0.12 * k);
  let d = Math.max(sdEllipse(x, y, w, h), y - 0.02 * L);
  if (y > 0) {
    for (let i = 0; i < 4; i++) {
      const x0 = (i - 1.5) * 0.2 * w;
      if (y < L * (0.7 + 0.12 * i)) {
        const sway = Math.sin(y * 0.07 - ph * 1.3 + i * 1.7) * 0.06 * L * (y / L);
        d = Math.min(d, Math.abs(x - x0 - sway) - 0.8);
      }
    }
    if (y < 0.45 * L) {
      const sw = Math.sin(y * 0.05 - ph + 0.5) * 0.04 * L;
      d = Math.min(d, Math.abs(x - sw) - 0.06 * L * (1 - y / (0.45 * L)));
    }
  }
  return d;
}

const SHAPES = { whale: sdWhale, shark: sdShark, sfish: sdSideFish, turtle: sdTurtle };
// Bounding box around each silhouette, in body lengths: [halfWidth, centreOffsetY, halfHeight].
const EXTENT = {
  whale: [0.66, 0.07, 0.25],
  shark: [0.67, -0.015, 0.28],
  sfish: [0.7, -0.04, 0.24],
  turtle: [0.62, 0.15, 0.37],
  jelly: [0.5, 0.33, 0.75],
};
const MAX_PITCH = { whale: 0.1, shark: 0.15, turtle: 0.2, sfish: 0.5 };

function rim(d) {
  if (d >= 1.2) return 0;
  if (d > 0) return 1 - d / 1.2;
  if (d > -1.6) return 1;
  return FILL;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLElement} ground  the frame-stack element whose hatch this replaces
 */
export function createLivingHatch(canvas, ground) {
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, dpr = 1, t = 0, last = 0, raf = 0;
  let cols = 0, rows = 0;
  let marks = new Uint8Array(0);
  let creatures = [];
  let snow = [];
  let ripples = [];
  let lastTop = null;
  let quiet = 0; // seconds since the page last scrolled
  const pointer = { x: 0, y: 0, active: false };
  const school = { members: [], state: "away", timer: START_DELAY, s1: rand(0, 10), s2: rand(0, 10), side: 1, exitX: 0 };
  let hoverCursor = false;
  const styles = new Map(); // stroke colour per path key, built on first use

  // sample() writes here instead of returning arrays, to avoid per-sample garbage
  let G = 0;
  let C = 0;
  let B = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    cols = Math.ceil(w / TILE);
    rows = Math.ceil(h / TILE);
    marks = new Uint8Array(cols * rows);
  }

  /* ---------- population: everyone starts off-screen ---------- */

  function offscreenX(side, L) {
    return side > 0 ? -0.75 * L : w + 0.75 * L;
  }

  function swimmer(kind, L, depth, cruise, par, wait) {
    const side = pick([1, -1]); // +1 enters from the left heading right
    const y = rand(0.15, 0.85) * h;
    return {
      kind, len: L * SCALE, depth, cruise, par, wait, out: true,
      x: offscreenX(side, L * SCALE), y, baseY: y, vx: side * cruise, vy: 0,
      phase: rand(0, 6), seed: rand(0, 10), flash: 0, kick: 0,
    };
  }

  function jelly(delay) {
    const L = rand(70, 100) * SCALE;
    return {
      kind: "jelly", len: L, depth: rand(0.65, 0.95), par: 0.45,
      x: rand(0.05, 0.95) * w, y: h + 0.4 * L, vx: 0, vy: 0, wait: delay, out: true,
      phase: rand(0, 6), seed: rand(0, 10), flash: 0, kick: 0,
    };
  }

  function populate() {
    creatures = [
      swimmer("whale", 480, 0.6, 18, 0.12, START_DELAY + rand(10, 20)),
      swimmer("shark", 230, 0.8, 38, 0.3, START_DELAY + rand(3, 8)),
      swimmer("turtle", 110, 0.85, 20, 0.35, START_DELAY + rand(14, 26)),
      jelly(START_DELAY + rand(1, 4)),
      jelly(START_DELAY + rand(8, 14)),
      jelly(START_DELAY + rand(16, 24)),
    ];
    school.members = Array.from({ length: SCHOOL_SIZE }, () => ({
      kind: "sfish", len: 58 * SCALE * rand(0.85, 1.1), depth: 1, par: 0.5, school: true,
      x: -9999, y: -9999, vx: 0, vy: 0, phase: rand(0, 6), flash: 0, kick: 0, hidden: true,
    }));
    creatures.push(...school.members);
    snow = Array.from({ length: SNOW }, () => ({
      x: rand(0, w), y: rand(0, h), vy: rand(3, 9), s: rand(0.8, 1.6), a: rand(0.12, 0.35), seed: rand(0, 10),
    }));
  }

  /* ---------- behaviour ---------- */

  function schoolTarget() {
    if (school.state === "leaving") return [school.exitX, h * 0.5];
    return [
      w * (0.5 + 0.38 * Math.sin(t * 0.07 + school.s1)),
      h * (0.5 + 0.32 * Math.sin(t * 0.11 + school.s2)),
    ];
  }

  function stepSchool(dt) {
    const fish = school.members;
    school.timer -= dt;
    if (school.state === "away") {
      if (school.timer > 0 || quiet < QUIET) return;
      // enter as a group from one side
      school.side = pick([1, -1]);
      const y = rand(0.3, 0.7) * h;
      for (const f of fish) {
        f.x = school.side > 0 ? -f.len - rand(0, 80) : w + f.len + rand(0, 80);
        f.y = y + rand(-40, 40);
        f.vx = school.side * 40;
        f.vy = 0;
        f.hidden = false;
      }
      school.state = "visiting";
      school.timer = rand(25, 40);
    } else if (school.state === "visiting" && school.timer <= 0) {
      school.state = "leaving";
      const goRight = fish.reduce((s, f) => s + f.x, 0) / fish.length > w / 2;
      school.exitX = goRight ? w + 400 : -400;
    } else if (school.state === "leaving") {
      const out = fish.every((f) => f.x < -f.len * 1.2 || f.x > w + f.len * 1.2);
      if (out) {
        school.state = "away";
        school.timer = rand(8, 16);
        for (const f of fish) f.hidden = true;
        return;
      }
    }

    const [tx, ty] = schoolTarget();
    for (const a of fish) {
      let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0, n = 0;
      for (const b of fish) {
        if (a === b) continue;
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 130 * 130) {
          n++;
          ax += b.vx; ay += b.vy; cx += b.x; cy += b.y;
          const min = (a.len + b.len) * 0.5;
          if (d2 < min * min && d2 > 0.01) {
            const d = Math.sqrt(d2);
            sx += (dx / d) * (min - d);
            sy += (dy / d) * (min - d);
          }
        }
      }
      let fx = sx * 3 + (tx - a.x) * 0.02;
      let fy = sy * 3 + (ty - a.y) * 0.02;
      if (n) {
        fx += (ax / n - a.vx) * 0.6 + (cx / n - a.x) * 0.15;
        fy += (ay / n - a.vy) * 0.6 + (cy / n - a.y) * 0.15;
      }
      if (pointer.active) {
        const dx = a.x - pointer.x, dy = a.y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < 170 && d > 0.01) {
          const k = 1500 * (1 - d / 170);
          fx += (dx / d) * k;
          fy += (dy / d) * k;
          // startled fish shimmer
          a.flash = Math.max(a.flash, 0.9 * (1 - d / 170));
        }
      }
      a.vx += fx * dt;
      a.vy += fy * dt;
      a.vy *= 1 - Math.min(1, dt * 1.2); // side-on fish swim mostly level
      const sp = Math.hypot(a.vx, a.vy) || 1;
      const s2 = clamp(sp, 24, 170);
      const target = s2 > 60 ? s2 - (s2 - 60) * dt * 1.5 : s2;
      a.vx = (a.vx / sp) * target;
      a.vy = (a.vy / sp) * target;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.phase += dt * (6 + target * 0.08);
    }
  }

  function step(dt) {
    t += dt;
    quiet += dt;
    for (const a of creatures) {
      if (a.flashDelay > 0) {
        a.flashDelay -= dt;
        if (a.flashDelay <= 0) a.flash = 1;
      }
      // ease out: bright at first, then a long soft tail back to resting
      a.flash = a.flash > 0.01 ? a.flash * Math.exp(-dt * 1.3) : 0;
      a.kick = Math.max(0, a.kick - dt * 0.6);
      if (a.school) continue;

      if (a.out) {
        a.wait -= dt;
        if (a.wait > 0 || quiet < QUIET) continue;
        a.out = false;
      }
      if (a.kind === "jelly") {
        a.phase += dt * (1.8 + 4 * a.kick);
        a.vy = -(5 + 24 * Math.max(0, Math.sin(a.phase)) + 90 * a.kick);
        a.vx = Math.sin(t * 0.1 + a.seed) * 4;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        if (a.y < -1.2 * a.len) Object.assign(a, jelly(rand(4, 14)));
        continue;
      }
      const f = Math.sign(a.vx) || 1;
      a.baseY += Math.sin(t * 0.13 + a.seed) * 4 * dt;
      a.y = a.baseY + Math.sin(t * 0.25 + a.seed) * 18;
      a.vy = Math.cos(t * 0.25 + a.seed) * 4.5;
      a.vx = f * a.cruise * (1 + 2.2 * a.kick);
      a.x += a.vx * dt;
      const beat = a.kind === "whale" ? 0.8 : a.kind === "shark" ? 3.2 : 1.7;
      a.phase += dt * beat * (1 + 3 * a.kick);
      const m = a.len * 0.75;
      if ((f > 0 && a.x > w + m) || (f < 0 && a.x < -m)) {
        // rest off-screen, then come back from the side it left, at a new depth
        a.vx = -a.vx;
        a.baseY = rand(0.15, 0.85) * h;
        a.wait = rand(6, 20);
        a.out = true;
      }
    }
    stepSchool(dt);
    ripples = ripples.filter((r) => (r.age += dt) < r.life);
    for (const s of snow) {
      s.y += s.vy * dt;
      s.x += Math.sin(t * 0.3 + s.seed) * 3 * dt;
      if (s.y > h + 2) { s.y = -2; s.x = rand(0, w); }
    }
  }

  // Scrolling moves the page past creatures at different depths.
  function parallax(top) {
    if (lastTop === null) { lastTop = top; return; }
    const ds = lastTop - top;
    lastTop = top;
    if (!ds) return;
    quiet = 0;
    for (const a of creatures) {
      if (a.hidden) continue;
      const k = a.par;
      a.y -= ds * k;
      if (a.baseY !== undefined) a.baseY -= ds * k;
    }
    for (const s of snow) s.y = (((s.y - ds * 0.6) % h) + h) % h;
  }

  /* ---------- hit testing and responses ---------- */

  function visible(a) {
    return !a.hidden && !a.out;
  }

  function bodies() {
    const out = [];
    for (const a of creatures) {
      if (!visible(a)) continue;
      const b = { a, kind: a.kind, x: a.x, y: a.y, L: a.len, phase: a.phase, depth: a.depth, flash: a.flash, kick: a.kick };
      if (a.kind === "jelly") {
        b.jelly = true;
        b.st = 0;
      } else {
        const f = Math.sign(a.vx) || 1;
        const mp = MAX_PITCH[a.kind];
        const th = clamp(Math.atan2(a.vy, Math.abs(a.vx)), -mp, mp);
        b.f = f; b.ct = Math.cos(th); b.st = Math.sin(th); b.hx = f * b.ct;
      }
      const [ex, eo, ey] = EXTENT[a.kind];
      b.Rx = ex * a.len + 2;
      b.Ry = ey * a.len + ex * a.len * Math.abs(b.st) + 2;
      b.oy = eo * a.len;
      b.hue = HUE_INDEX[a.kind];
      out.push(b);
    }
    return out;
  }

  function distance(b, dx, dy) {
    if (b.jelly) return sdJelly(dx, dy, b.L, b.phase);
    const u = dx * b.hx + dy * b.st;
    const v = -dx * b.f * b.st + dy * b.ct;
    return SHAPES[b.kind](u, v, b.L, b.phase, b.kick);
  }

  function hit(x, y) {
    // nearest first: jellies and fish sit in front of the whale
    const list = bodies().sort((p, q) => q.depth - p.depth);
    for (const b of list) {
      const dx = x - b.x, dy = y - b.y;
      if (Math.abs(dx) > b.Rx || Math.abs(dy - b.oy) > b.Ry) continue;
      if (distance(b, dx, dy) < 6) return b.a;
    }
    return null;
  }

  function respond(a, x, y) {
    const hue = HUE_INDEX[a.kind];
    a.flash = 1;
    a.kick = 1;
    const big = a.kind === "whale";
    ripples.push({ x, y, hue, age: 0, life: big ? 2.4 : 1.4, speed: big ? 150 : 220, width: big ? 26 : 16 });
    if (big) ripples.push({ x, y, hue, age: -0.5, life: 2.4, speed: 150, width: 26 });
    if (a.school) {
      // the flash travels through the school, and everyone darts away
      for (const f of school.members) {
        const dx = f.x - x, dy = f.y - y;
        const d = Math.hypot(dx, dy) || 1;
        f.flashDelay = d / 420;
        f.vx += (dx / d) * 160;
        f.vy += (dy / d) * 90;
      }
    }
  }

  /* ---------- drawing ---------- */

  // G: brightness 0..1. C: hue index. B: how far the colour has moved from
  // the resting accent toward that hue, so a flash fades in colour and light together.
  function sample(x, y, list, rips) {
    let g = 0;
    let c = 0;
    let bl = 0;
    for (const b of list) {
      const dx = x - b.x, dy = y - b.y;
      if (dx > b.Rx || dx < -b.Rx || dy - b.oy > b.Ry || dy - b.oy < -b.Ry) continue;
      const r = rim(distance(b, dx, dy));
      if (!r) continue;
      const lit = Math.max(r * b.depth * GLOW, r * b.flash);
      if (lit > g) {
        g = lit;
        c = b.hue;
        bl = Math.min(1, b.flash);
      }
    }
    for (const rp of rips) {
      const d = Math.abs(Math.hypot(x - rp.x, y - rp.y) - rp.r);
      if (d < rp.width) {
        const v = (1 - d / rp.width) * rp.k;
        if (v > g) { g = v; c = rp.hue; bl = 1; }
      }
    }
    G = g;
    C = c;
    B = bl;
  }

  function draw(off) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = rgb(BG_RGB, BG_RGB, 0);
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 1;
    ctx.lineCap = "round";

    const base = new Path2D();
    const start = off - Math.ceil(off / D) * D;
    for (let c = start; c < w + h + D; c += D) {
      base.moveTo(c, 0);
      base.lineTo(c - h, h);
    }
    ctx.strokeStyle = rgb(LINE, LINE, 0);
    ctx.stroke(base);

    const list = bodies();
    const rips = ripples
      .filter((r) => r.age > 0)
      .map((r) => {
        const p = r.age / r.life;
        return { ...r, r: r.age * r.speed, k: (1 - p) * (1 - p) * 0.9 };
      });
    if (list.length || rips.length) drawLit(list, rips, start);

    for (const s of snow) {
      ctx.fillStyle = `rgba(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]},${s.a})`;
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
  }

  function markBox(x0p, y0p, x1p, y1p) {
    if (x1p < 0 || x0p > w || y1p < 0 || y0p > h) return;
    const x0 = clamp(Math.floor(x0p / TILE), 0, cols - 1);
    const x1 = clamp(Math.floor(x1p / TILE), 0, cols - 1);
    const y0 = clamp(Math.floor(y0p / TILE), 0, rows - 1);
    const y1 = clamp(Math.floor(y1p / TILE), 0, rows - 1);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) marks[ty * cols + tx] = 1;
  }

  function drawLit(list, rips, off) {
    marks.fill(0);
    for (const b of list) markBox(b.x - b.Rx, b.y + b.oy - b.Ry, b.x + b.Rx, b.y + b.oy + b.Ry);
    for (const r of rips) {
      const R = r.r + r.width;
      markBox(r.x - R, r.y - R, r.x + R, r.y + R);
    }

    const style = (key) => {
      const odd = key < 0;
      const k = odd ? -1 - key : key;
      const lvl = k % (LEVELS + 1);
      const bs = Math.floor(k / (LEVELS + 1)) % (BLEND + 1);
      const hue = PALETTE[Math.floor(k / ((LEVELS + 1) * (BLEND + 1)))];
      const t = bs / BLEND;
      const target = [0, 1, 2].map((i) => ACCENT[i] + (hue[i] - ACCENT[i]) * t);
      return odd ? rgb(BG_RGB, target, (lvl / LEVELS) * 0.88) : rgb(LINE, target, lvl / LEVELS);
    };
    const m = STEP + 2;
    const stride = D / 2; // extra lines between the hatch, lit only inside creatures

    for (let ty = 0; ty < rows; ty++) {
      for (let tx = 0; tx < cols; tx++) {
        if (!marks[ty * cols + tx]) continue;
        const X = tx * TILE;
        const Y = ty * TILE;
        const near = list.filter(
          (b) => b.x + b.Rx > X - m && b.x - b.Rx < X + TILE + m && b.y + b.oy + b.Ry > Y - m && b.y + b.oy - b.Ry < Y + TILE + m,
        );
        const nearR = rips.filter((r) => {
          const cx = clamp(r.x, X, X + TILE), cy = clamp(r.y, Y, Y + TILE);
          const dmin = Math.hypot(r.x - cx, r.y - cy);
          const fx = Math.max(Math.abs(r.x - X), Math.abs(r.x - X - TILE));
          const fy = Math.max(Math.abs(r.y - Y), Math.abs(r.y - Y - TILE));
          return dmin < r.r + r.width && Math.hypot(fx, fy) > r.r - r.width;
        });
        if (!near.length && !nearR.length) continue;

        const paths = new Map();
        const add = (key, x0, y0, x1, y1) => {
          let p = paths.get(key);
          if (!p) paths.set(key, (p = new Path2D()));
          p.moveTo(x0, y0);
          p.lineTo(x1, y1);
        };
        const cmin = X + Y - 2 * m;
        const cmax = X + Y + 2 * TILE + 2 * m;
        const k0 = Math.ceil((cmin - off) / stride);
        for (let k = k0; off + k * stride <= cmax; k++) {
          const c = off + k * stride;
          const odd = k % 2 !== 0;
          const ylo = Math.max(Y - m, c - X - TILE - m);
          const yhi = Math.min(Y + TILE + m, c - X + m);
          if (yhi <= ylo) continue;
          let px = 0, py = 0, pg = 0, pc = 0, pb = 0, first = true;
          for (let y = Math.floor(ylo / STEP) * STEP; y <= yhi + STEP; y += STEP) {
            const x = c - y;
            sample(x, y, near, nearR);
            if (!first) {
              const lvl = Math.round(((G + pg) / 2) * LEVELS);
              const hue = G >= pg ? C : pc;
              const bs = Math.round((G >= pg ? B : pb) * BLEND);
              const key = (hue * (BLEND + 1) + bs) * (LEVELS + 1) + lvl;
              if (!odd) add(key, px, py, x, y);
              else if (lvl > 0) add(-1 - key, px, py, x, y);
            }
            first = false;
            px = x; py = y; pg = G; pc = C; pb = B;
          }
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(X, Y, TILE, TILE);
        ctx.clip();
        ctx.fillStyle = rgb(BG_RGB, BG_RGB, 0);
        ctx.fillRect(X, Y, TILE, TILE);
        for (const [key, p] of paths) {
          let st = styles.get(key);
          if (!st) styles.set(key, (st = style(key)));
          ctx.strokeStyle = st;
          ctx.stroke(p);
        }
        ctx.restore();
      }
    }
  }

  /* ---------- loop and input ---------- */

  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    // Lines sit where x+y = left+top + k*D in the frame's own box, which is
    // where its CSS gradient puts them; +0.707 centres the 1px stroke.
    const rect = ground.getBoundingClientRect();
    parallax(rect.top);
    step(dt);
    draw(rect.left + rect.top + 0.707);
    raf = requestAnimationFrame(frame);
  }

  // Only the bare hatch counts: clicks on content boxes never reach the fish.
  const onGround = (e) => e.target === ground;

  const onMove = (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = onGround(e);
    if (e.pointerType !== "mouse") return;
    const over = pointer.active && !!hit(e.clientX, e.clientY);
    if (over !== hoverCursor) {
      hoverCursor = over;
      ground.style.cursor = over ? "pointer" : "";
    }
  };
  const onLeave = () => (pointer.active = false);
  const onDown = (e) => {
    if (!onGround(e)) return;
    const a = hit(e.clientX, e.clientY);
    if (a) respond(a, e.clientX, e.clientY);
  };

  resize();
  populate();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    ground.style.cursor = "";
  };
}
