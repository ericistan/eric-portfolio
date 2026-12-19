import { LENS, trussHeight } from "./hallLens";
import { compose } from "./view";

// The hall, a stage layer (RiveStage) from /rive/sparring.riv: everything
// behind him, drawn back to front through this frame's camera (hallLens.js),
// so the floor under his feet is where his feet are drawn and the far side
// slides past with true parallax as you lean, duck and circle. Each artboard
// is laid on the hall by an affine fitted where it stands: plain pieces keep
// their art, and the floor and ropes get their corners from the camera.
//
// Artboards:
//   Plate    the painted crowd (an AI-generated image), tiled round the hall, every other copy mirrored
//   Crowd    two rows of soft silhouettes nearer than the plate, tiled
//   Flash    a camera flash in the crowd
//   Haze     smoke drifting between the crowd and the ring, tiled
//   Floor    the canvas: its six corners come from view model "Floor" (x0 to y5, ring units)
//   Mark     the print in the middle of the canvas
//   Scuff    wear on the canvas, laid down where the rules of the game never look
//   Pool     the lamp's light on the canvas, round his feet
//   Side     three ropes along one side; each rope is a polygon of 16 corners, view model "Side"
//            (a0x, a0y ... c15y, ring units): eight along the top edge, then back along the bottom
//   Post     a corner post, its pad coloured by view model "Post" (pad: color)
//   Beam     the light from the lamps down to the pool, with the veil that dims the hall on a tell
//   Rig      the truss, its lamps and the scoreboard (the clock is DOM text laid over it, see rigMatrix)
//
// View model "Light", one instance shared by Crowd, Haze, Pool and Beam:
//   tell   number  0 to 1, the beam and pool narrow and the hall dims
//   open   number  0 to 1, the gold beam and pool; the crowd stands up
//   sweep  number  radians, the gold beam swinging in from the side as he opens
//   drift  number  seconds of fight clock for the haze and the dust (held still with reduced motion)
//   flash  number  0 to 1, a camera flash lighting the haze

const RING = 3.15; // ropes, from the centre, in metres
const APRON = 3.6; // edge of the canvas
const NEAR = 0.3; // nothing nearer your eyes than this is drawn
const ROPES = [0.9, 0.56, 0.24]; // heights of the three ropes, top to bottom
const ROPE = { radius: 0.032, sag: 0.12, along: 8 };
// Yours is blue, far left as you start; his is red, across the diagonal.
const CORNERS = [
  [-1, -1, [34, 87, 231]],
  [1, -1, [232, 225, 216]],
  [1, 1, [227, 36, 43]],
  [-1, 1, [232, 225, 216]],
];
// Strips round the hall: how far out from the centre, and what one tile covers.
// The plate's wall top meets the floor of the seats at `wall` metres up.
const PLATE = { reach: 10, wide: 21.3, size: [1344, 756], wall: [672, 566], height: 1.6 };
const CROWD = { reach: 4.9, wide: 24, size: [2400, 600], ground: 600 };
const HAZE = { reach: 5.6, wide: 24, size: [2400, 800], ground: 800, height: -1.2 };
// Wear on the canvas: x, z in metres, size, turn in radians.
const SCUFFS = [
  [-1.9, 0.6, 1.2, 0.4], [1.2, 1.4, 1.6, -0.3], [0.4, -1.7, 1, 0.9], [-0.8, 2.1, 1.8, 0.1],
  [2.2, -0.9, 1.3, 1.3], [-2.4, -1.8, 1.1, -0.7], [1.9, 2.4, 1.2, 0.5], [-1.3, -0.4, 0.9, 2.1],
  [0.9, 0.3, 0.8, -1.1], [-0.2, 1.1, 1, 0.7], [2.7, 0.9, 0.9, -0.2], [-2.8, 0.2, 1, 1.6],
];
// Camera flashes: where round the hall (0 to 1), how high, size, cycle offset, seconds per cycle.
const FLASHES = [
  [0.03, 1.5, 1.1, 0.1, 2.3], [0.14, 1.2, 0.8, 0.55, 3.1], [0.25, 1.9, 1.4, 0.8, 2.7], [0.33, 1.5, 1, 0.3, 3.4],
  [0.42, 1.2, 0.8, 0.7, 2.1], [0.52, 1.9, 1.3, 0.05, 3], [0.62, 1.5, 1.1, 0.45, 2.5], [0.72, 1.2, 0.9, 0.9, 3.6],
  [0.8, 1.9, 1.2, 0.65, 2.2], [0.91, 1.5, 1, 0.2, 2.9], [0.07, 1.9, 1, 0.35, 2.6], [0.11, 1.5, 0.9, 0.75, 3.3],
  [0.19, 1.2, 1.2, 0.15, 2.4], [0.88, 1.2, 1.1, 0.5, 2.8], [0.95, 1.9, 0.9, 0.85, 3.2], [0.58, 1.2, 1, 0.6, 2.6],
];

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const UP = [0, 1, 0];

// The affine, in ring units, that puts artboard point `anchor` at world point p,
// with one artboard unit along world vectors u (its x) and w (its y), fitted
// over `step` units. Null when p is behind you.
const lay = (cam, p, u, w, anchor, step = 1) => {
  const o = cam.project(p);
  if (o[2] < NEAR) return null;
  const a = cam.project(add(p, u, step));
  const b = cam.project(add(p, w, step));
  const ax = [(a[0] - o[0]) / step, (a[1] - o[1]) / step];
  const bx = [(b[0] - o[0]) / step, (b[1] - o[1]) / step];
  return [ax[0], ax[1], bx[0], bx[1], o[0] - ax[0] * anchor[0] - bx[0] * anchor[1], o[1] - ax[1] * anchor[0] - bx[1] * anchor[1]];
};

// A strip of tiles round the hall, reach metres out from the centre, scrolling
// as you turn at the rate a ring of that size would. Calls draw(matrix, i) for
// each tile on screen, where matrix takes artboard units (`perMetre` to a metre)
// with `anchor` at the strip's foot, `height` metres up.
const strip = (cam, half, { reach, wide, height = 0 }, perMetre, anchor, draw) => {
  const foot = [cam.ahead[0] * reach, height, cam.ahead[2] * reach];
  const base = lay(cam, foot, cam.right, UP, [0, 0]);
  if (!base) return;
  const along = Math.hypot(base[0], base[1]);
  const room = (half.w + 200) / along + wide;
  const centre = reach * cam.turn;
  for (let i = Math.floor((centre - room) / wide); i <= Math.ceil((centre + room) / wide); i += 1) {
    const u = centre - i * wide;
    const mirror = i % 2 ? -1 : 1;
    const k = 1 / perMetre;
    const [a, b, c, d] = [base[0] * k * mirror, base[1] * k * mirror, -base[2] * k, -base[3] * k];
    const [x, y] = [base[4] + base[0] * u, base[5] + base[1] * u];
    draw([a, b, c, d, x - a * anchor[0] - c * anchor[1], y - b * anchor[0] - d * anchor[1]], i);
  }
};

// The canvas, cut where it passes behind your eyes: up to six corners on screen.
const floorCorners = (cam) => {
  const square = [[-APRON, 0, -APRON], [APRON, 0, -APRON], [APRON, 0, APRON], [-APRON, 0, APRON]];
  const depth = (p) => cam.project(p)[2];
  const kept = [];
  square.forEach((p, i) => {
    const q = square[(i + 1) % 4];
    const [dp, dq] = [depth(p), depth(q)];
    if (dp >= NEAR) kept.push(p);
    if (dp >= NEAR !== dq >= NEAR) kept.push(add(p, add(q, p, -1), (NEAR - dp) / (dq - dp)));
  });
  return kept.map((p) => cam.project(p));
};

// One rope along a side, as the 16 corners of its outline on screen. Samples
// are spread evenly on screen, not along the rope, and stop short of your eyes.
const ropeOutline = (cam, a, b, height, out, shiver, time) => {
  const at = (t) => {
    const swing = shiver * Math.sin(Math.PI * t);
    const y = height - ROPE.sag * 4 * t * (1 - t) + swing * 0.07 * Math.sin(time * 47 + t * 11);
    return add([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t], out, swing * 0.035 * Math.sin(time * 31 + t * 7));
  };
  const [da, db] = [cam.project(at(0))[2], cam.project(at(1))[2]];
  if (da < NEAR && db < NEAR) return null;
  const t0 = da < NEAR ? (NEAR - da) / (db - da) : 0;
  const t1 = db < NEAR ? (NEAR - da) / (db - da) : 1;
  const [w0, w1] = [1 / Math.max(NEAR, da + (db - da) * t0), 1 / Math.max(NEAR, da + (db - da) * t1)];
  const points = [];
  for (let j = 0; j < ROPE.along; j += 1) {
    const s = j / (ROPE.along - 1);
    const t = t0 + ((t1 - t0) * s * w1) / ((1 - s) * w0 + s * w1);
    const p = at(t);
    const c = cam.project(p);
    const top = cam.project(add(p, UP, ROPE.radius));
    points.push([c[0], c[1], Math.hypot(top[0] - c[0], top[1] - c[1])]);
  }
  // Out to either side of the rope's line on screen, as thick as the rope there.
  const sides = points.map(([x, y, r], j) => {
    const [prev, next] = [points[Math.max(0, j - 1)], points[Math.min(points.length - 1, j + 1)]];
    const [tx, ty] = [next[0] - prev[0], next[1] - prev[1]];
    const n = Math.hypot(tx, ty) || 1;
    return [x, y, (-ty / n) * r, (tx / n) * r];
  });
  return [...sides.map(([x, y, nx, ny]) => [x + nx, y + ny]), ...sides.reverse().map(([x, y, nx, ny]) => [x - nx, y - ny])];
};

// Where the truss hangs and which way it faces: it turns with you, so the
// board always faces you. Ring units for one artboard unit, origin at the truss's middle.
export const rigMatrix = (cam, rig) => lay(cam, [0, trussHeight(rig), 0], add([0, 0, 0], cam.right, 1 / LENS.perMetre), [0, -1 / LENS.perMetre, 0], [0, 0], 100);

const glowAt = (clock, offset, period) => {
  const phase = (clock / period + offset) % 1;
  return phase < 0.05 ? 1 - phase / 0.05 : 0;
};

const plain = (source, name, vm) => {
  const artboard = source.artboardByName(name);
  if (vm) artboard.bindViewModelInstance(vm);
  artboard.advance(0);
  return artboard;
};

export const makeHall = (source) => {
  const light = source.viewModelByName("Light").defaultInstance();
  const lit = Object.fromEntries(["tell", "open", "sweep", "drift", "flash"].map((k) => [k, light.number(k)]));
  const art = {
    plate: plain(source, "Plate"),
    crowd: plain(source, "Crowd", light),
    flash: plain(source, "Flash"),
    haze: plain(source, "Haze", light),
    mark: plain(source, "Mark"),
    scuff: plain(source, "Scuff"),
    pool: plain(source, "Pool", light),
    beam: plain(source, "Beam", light),
    rig: plain(source, "Rig"),
  };
  const floorVm = source.viewModelByName("Floor").defaultInstance();
  const floor = { artboard: plain(source, "Floor", floorVm), corners: Array.from({ length: 6 }, (_, i) => [floorVm.number(`x${i}`), floorVm.number(`y${i}`)]) };
  const sideModel = source.viewModelByName("Side");
  const sides = CORNERS.map(() => {
    const vm = sideModel.defaultInstance();
    const ropes = ["a", "b", "c"].map((r) => Array.from({ length: ROPE.along * 2 }, (_, i) => [vm.number(`${r}${i}x`), vm.number(`${r}${i}y`)]));
    return { vm, ropes, artboard: plain(source, "Side", vm) };
  });
  const postModel = source.viewModelByName("Post");
  const posts = CORNERS.map(([sx, sz, rgb]) => {
    const vm = postModel.defaultInstance();
    vm.color("pad").argb(255, ...rgb);
    return { vm, at: [sx * RING, 0, sz * RING], artboard: plain(source, "Post", vm) };
  });
  let drift = 0;

  return {
    draw({ v, half, dpr, dt, reduced, cam, drawAt }) {
      const screen = [half.scale * dpr, 0, 0, half.scale * dpr, (half.w - 720) * half.scale * dpr, (half.h - 450) * half.scale * dpr];
      const put = (artboard, m) => m && drawAt(artboard, compose(screen, m));
      const { tell, open } = v.light;
      let flash = 0;
      const flashes = [];
      if (!reduced) {
        drift += dt;
        for (const [along, height, size, offset, period] of FLASHES) {
          const glow = glowAt(v.flash, offset, period) * (1 - tell);
          if (glow > 0.02) flashes.push([along, height, size * glow]);
          flash = Math.max(flash, glow);
        }
      }
      const next = { tell, open, sweep: reduced ? 0 : (1 - open) * 0.42, drift, flash: flash * 0.8 };
      for (const k in next) if (lit[k].value !== next[k]) lit[k].value = next[k];
      for (const k of ["crowd", "haze", "pool", "beam"]) art[k].advance(0);

      strip(cam, half, PLATE, PLATE.size[0] / PLATE.wide, PLATE.wall, (m) => put(art.plate, m));
      strip(cam, half, CROWD, 100, [CROWD.size[0] / 2, CROWD.ground], (m) => put(art.crowd, m));
      // The flashes sit in the crowd's strip, pinned to places round the hall.
      const reach = CROWD.reach;
      for (const [along, height, size] of flashes) {
        const turn = along * Math.PI * 2 + Math.round((cam.turn - along * Math.PI * 2) / (Math.PI * 2)) * Math.PI * 2;
        const p = [-Math.sin(turn) * reach, height, -Math.cos(turn) * reach];
        const k = (size * 0.004) / 0.6;
        put(art.flash, lay(cam, p, add([0, 0, 0], cam.right, k), [0, -k, 0], [30, 30], 10));
      }
      strip(cam, half, HAZE, 100, [HAZE.size[0] / 2, HAZE.ground], (m) => put(art.haze, m));

      const corners = floorCorners(cam);
      for (let i = 0; i < 6; i += 1) {
        const c = corners[Math.min(i, corners.length - 1)];
        floor.corners[i][0].value = c[0];
        floor.corners[i][1].value = c[1];
      }
      floor.artboard.advance(0);
      put(floor.artboard, [1, 0, 0, 1, 0, 0]);
      put(art.mark, lay(cam, [0, 0, 0], [0.01, 0, 0], [0, 0, 0.01], [80, 80], 40));
      for (const [x, z, size, turn] of SCUFFS) {
        const [c, s] = [Math.cos(turn) * size * 0.01, Math.sin(turn) * size * 0.01];
        put(art.scuff, lay(cam, [x, 0, z], [c, 0, s], [-s, 0, c], [100, 40], 40));
      }
      put(art.pool, lay(cam, cam.foot, add([0, 0, 0], cam.right, 0.01), add([0, 0, 0], cam.ahead, -0.01), [200, 120], 60));

      // Ropes and posts, far to near.
      const shiver = reduced ? 0 : v.wobble ** 2;
      const pieces = [];
      CORNERS.forEach((_, i) => {
        const [a, b] = [posts[i].at, posts[(i + 1) % 4].at];
        const outward = [Math.sign(a[0] + b[0]) * (a[0] === b[0] ? 1 : 0), 0, Math.sign(a[2] + b[2]) * (a[2] === b[2] ? 1 : 0)];
        const outlines = ROPES.map((h) => ropeOutline(cam, a, b, h, outward, shiver, v.time));
        if (!outlines[0]) return;
        const middle = cam.project([(a[0] + b[0]) / 2, 0.5, (a[2] + b[2]) / 2])[2];
        const near = Math.min(cam.project(a)[2], cam.project(b)[2]);
        pieces.push({ depth: Math.max(near, middle), draw: () => {
          const side = sides[i];
          outlines.forEach((outline, r) => outline?.forEach(([x, y], j) => {
            side.ropes[r][j][0].value = x;
            side.ropes[r][j][1].value = y;
          }));
          side.artboard.advance(0);
          put(side.artboard, [1, 0, 0, 1, 0, 0]);
        } });
      });
      for (const post of posts) {
        const m = lay(cam, post.at, add([0, 0, 0], cam.right, 0.01), [0, -0.01, 0], [20, 120], 50);
        if (m) pieces.push({ depth: cam.project(post.at)[2], draw: () => put(post.artboard, m) });
      }
      pieces.sort((p, q) => q.depth - p.depth).forEach((p) => p.draw());

      const truss = trussHeight(v.rig);
      const top = [0, truss - 40 / LENS.perMetre, 0];
      const o = cam.project(top);
      const bottom = cam.project(cam.foot);
      const side = cam.project(add(top, cam.right, 100 / LENS.perMetre));
      if (o[2] > NEAR) {
        const ax = [(side[0] - o[0]) / 100, (side[1] - o[1]) / 100];
        const ay = [(bottom[0] - o[0]) / 1000, (bottom[1] - o[1]) / 1000];
        put(art.beam, [ax[0], ax[1], ay[0], ay[1], o[0] - ax[0] * 500, o[1] - ax[1] * 500]);
      }
      const rig = rigMatrix(cam, v.rig);
      put(art.rig, rig && compose(rig, [1, 0, 0, 1, -500, -500]));
    },
    delete() {
      for (const a of [...Object.values(art), floor.artboard, ...sides.map((s) => s.artboard), ...posts.map((p) => p.artboard)]) a.delete();
      for (const vm of [light, floorVm, ...sides.map((s) => s.vm), ...posts.map((p) => p.vm)]) vm.unref?.();
    },
  };
};
