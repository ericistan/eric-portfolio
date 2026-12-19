import { FEET, STANDS, apply, compose, headMatrix, scaleAbout, translate } from "./view.js";

// Your head as a camera in the hall, calibrated to the 2D math in view.js so
// the drawn fighter stays planted on the floor the Rive hall draws. World
// units are metres, y is up, he stands on the ring's centre.
//
// The 2D picture is a pinhole picture after three steps: the pinhole camera,
// a shift that puts the floor under his drawn feet, then the same lean, roll
// and shake the fighter gets. Lean and circling move the camera for real, so
// the hall shows true parallax around the one point that has to stay put.

// perMetre: ring units per metre where he stands, at zoom 1. That makes him
// about 1.8 m tall. back: how far your eyes are from him at zoom 1.
export const LENS = { eye: 1.2, back: 2.5, perMetre: 305 };
export const FOCAL = LENS.perMetre * LENS.back;
// Pan for one lap of the ring: four post gaps of the SVG ring.
const LAP = 4 * 1112;

// Your stool in your corner, between rounds: low, just inside the ropes,
// looking across the ring to his. hfov: how wide the lens is across the screen,
// wider on a landscape screen so both ropes beside you stay in. lift: on a tall
// screen the hall sits in the top of the picture, above the result.
const STOOL = { at: [-2.95, 0.8, -2.95], turn: -0.75 * Math.PI + 0.2, tilt: -0.05, hfov: { wide: 104, tall: 74 }, lift: 0.55 };

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp = (a, b, k) => a + (b - a) * k;
const shortest = (from, to) => from + ((((to - from + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;

// zoom steps you back rather than narrowing the lens, so the ring keeps its depth.
// A lean of camera.x ring units moves your head the distance that shifts him by that much,
// and a duck of camera.y lowers your eyes the same way.
export const headFor = ({ camera, zoom, pan }) => {
  const k = LENS.perMetre * zoom;
  const turn = (pan / LAP) * Math.PI * 2;
  const back = FOCAL / k;
  const side = -camera.x / k;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  return {
    k,
    turn,
    position: [side * cos + back * sin, LENS.eye + (camera.y ?? 0) / k, back * cos - side * sin],
    right: [cos, 0, -sin],
    forward: [-sin, 0, -cos],
  };
};

// Where he stands: drifting sideways with v.at, across your view.
export const footOf = (head, at) => [(head.right[0] * at) / LENS.perMetre, 0, (head.right[2] * at) / LENS.perMetre];

// World point to (x / depth, y / depth) for this head.
export const pinhole = (head, p) => {
  const r = p.map((n, i) => n - head.position[i]);
  const depth = dot(r, head.forward);
  return [dot(r, head.right) / depth, r[1] / depth];
};

// The affine from pinhole coordinates to ring units on screen, and the head it is for.
export const lensFor = (v) => {
  const head = headFor(v);
  const raw = [FOCAL, 0, 0, -FOCAL, 720, 720 - LENS.eye * head.k];
  const [x, y] = apply(raw, pinhole(head, footOf(head, v.at)));
  const [tx, ty] = apply(scaleAbout(v.zoom, FEET), [STANDS[0] + v.at, STANDS[1]]);
  return { head, ring: compose(headMatrix(v), compose(translate(tx - x, ty - y), raw)) };
};

// How high the truss hangs, in metres, for the rig height the 2D view picked.
export const trussHeight = (rig) => (STANDS[1] - rig) / LENS.perMetre;

// This frame's camera: your head in the fight, blended toward your stool as
// corner goes from 0 to 1. Both lenses are plain perspective, so blending them
// coefficient by coefficient is too. project(p) gives [x, y] in ring units on
// screen and the point's depth in metres (nothing behind you has a positive one).
// half: how much of the 1440 x 900 ring the screen shows, from its centre.
export const cameraFor = (v, half, corner = 0) => {
  const { head, ring } = lensFor(v);
  const fit = compose([1 / half.w, 0, 0, -1 / half.h, -720 / half.w, 450 / half.h], ring);
  const aspect = half.w / half.h;
  const fx = 1 / Math.tan((Math.PI / 360) * (aspect > 1 ? STOOL.hfov.wide : STOOL.hfov.tall));
  const k = corner;
  const lens = [lerp(fit[0], fx, k), fit[1] * (1 - k), fit[2] * (1 - k), lerp(fit[3], fx * aspect, k), fit[4] * (1 - k), lerp(fit[5], aspect > 1 ? 0 : STOOL.lift, k)];
  const turn = lerp(head.turn, shortest(head.turn, STOOL.turn), k);
  const tilt = STOOL.tilt * k;
  const position = head.position.map((n, i) => lerp(n, STOOL.at[i], k));
  // Turned, then tipped, as three.js orders a camera's YXZ rotation.
  const [sy, cy, sx, cx] = [Math.sin(turn), Math.cos(turn), Math.sin(tilt), Math.cos(tilt)];
  const right = [cy, 0, -sy];
  const up = [sy * sx, cx, cy * sx];
  const forward = [-sy * cx, sx, -cy * cx];
  const project = (p) => {
    const r = [p[0] - position[0], p[1] - position[1], p[2] - position[2]];
    const depth = dot(r, forward);
    const [px, py] = [dot(r, right) / depth, dot(r, up) / depth];
    return [720 + (lens[0] * px + lens[2] * py + lens[4]) * half.w, 450 - (lens[1] * px + lens[3] * py + lens[5]) * half.h, depth];
  };
  // ahead: level, the way you face. foot: the floor under him.
  return { project, turn, position, right, forward, ahead: [-sy, 0, -cy], foot: footOf(head, v.at) };
};
