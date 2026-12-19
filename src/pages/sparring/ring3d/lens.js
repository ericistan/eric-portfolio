import { FEET, STANDS, apply, compose, headMatrix, scaleAbout, translate } from "../view.js";

// Your head as a camera in the 3D hall, calibrated to the 2D math in view.js so
// the drawn fighter stays planted on the 3D floor. World units are metres, y is
// up, he stands on the ring's centre.
//
// The 2D picture is the 3D picture after three steps: a pinhole camera, a shift
// that puts the floor under his drawn feet, then the same lean, roll and shake
// the fighter gets. Lean and circling move the camera for real, so the hall
// shows true parallax around the one point that has to stay put.

// perMetre: ring units per metre where he stands, at zoom 1. That makes him
// about 1.8 m tall. back: how far your eyes are from him at zoom 1.
export const LENS = { eye: 1.2, back: 2.5, perMetre: 305 };
export const FOCAL = LENS.perMetre * LENS.back;
// Pan for one lap of the ring: four post gaps of the SVG ring.
const LAP = 4 * 1112;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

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
