import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  QuadraticBezierCurve3,
  RingGeometry,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { LENS } from "./lens.js";

// Everything in the hall, built once. Flat colours with no lighting, dark
// outlines from back faces pushed out (the inverted hull), static parts merged
// so the whole hall draws in about twenty calls. Colours are used as written,
// like the SVG, with no colour management.

export const HEX = {
  ink: 0x1a0d10,
  ground: 0x140c0e,
  sunken: 0x260f14,
  raised: 0x4a0f18,
  rule: 0x6b3a40,
  white: 0xfaf7f3,
  muted: 0xcdb9b4,
  gold: 0xffc629,
  red: 0xe3242b,
  blue: 0x2257e7,
  canvas: 0xdcd6cc,
  lamp: 0xffe2a8,
  haze: 0x8a5a5f,
  steel: 0x8b8583,
};
export const color = (hex) => new Color().setHex(hex, LinearSRGBColorSpace);
const css = (hex) => `#${hex.toString(16).padStart(6, "0")}`;
const u = (n) => n / LENS.perMetre; // SVG ring units to metres, where he stands

export const RING = 3.15; // ropes, from the centre
const APRON = 3.6; // edge of the canvas
const ROPES = [
  [0.9, HEX.red],
  [0.56, HEX.white],
  [0.24, HEX.blue],
];
const OUTLINE = 0.022;

// Strip what a flat material never reads and paint every vertex one colour.
const paint = (geo, hex) => {
  geo.deleteAttribute("normal");
  geo.deleteAttribute("uv");
  const c = color(hex);
  const n = geo.attributes.position.count;
  const rgb = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) rgb.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute("color", new BufferAttribute(rgb, 3));
  return geo;
};
const bare = (geo) => {
  geo.deleteAttribute("normal");
  geo.deleteAttribute("uv");
  return geo;
};

const flat = (opts) => new MeshBasicMaterial({ vertexColors: true, ...opts });
const hull = () => new MeshBasicMaterial({ color: color(HEX.ink), side: BackSide });

// A shape and its outline, both merged into their own pile.
const piece = (solid, outline, make, hex) => {
  solid.push(paint(make(0), hex));
  if (outline) outline.push(bare(make(OUTLINE)));
};

// Yours is blue, far left as you start; his is red, across the diagonal.
export const CORNERS = [
  [-1, -1, HEX.blue],
  [1, -1, HEX.white],
  [-1, 1, HEX.white],
  [1, 1, HEX.red],
];

// Posts, pads and the apron's edge, fixed to the world.
const buildRing = () => {
  const solid = [];
  const outline = [];
  for (const [sx, sz, pad] of CORNERS) {
    const [x, z] = [sx * RING, sz * RING];
    piece(solid, outline, (t) => new CylinderGeometry(0.05 + t, 0.05 + t, 1.3 + 2 * t, 8).translate(x, 0.45, z), HEX.steel);
    piece(solid, outline, (t) => new CylinderGeometry(0.13 + t, 0.13 + t, 0.84 + 2 * t, 12).translate(x, 0.56, z), pad);
  }
  for (let side = 0; side < 4; side += 1) {
    const turn = (side * Math.PI) / 2;
    solid.push(paint(new BoxGeometry(APRON * 2 + 0.06, 0.05, 0.06).translate(0, -0.02, APRON).rotateY(turn), HEX.ink));
  }
  return [mergeGeometries(solid), mergeGeometries(outline)];
};

// Three ropes a side, sagging a little. along: 0 to 1 down each span, for the shiver.
const buildRopes = () => {
  const solid = [];
  const outline = [];
  const span = (a, b, y, radius, hex) => {
    const mid = new Vector3((a[0] + b[0]) / 2, y - 0.12, (a[1] + b[1]) / 2);
    const curve = new QuadraticBezierCurve3(new Vector3(a[0], y, a[1]), mid, new Vector3(b[0], y, b[1]));
    const geo = new TubeGeometry(curve, 32, radius, 6);
    const along = new Float32Array(geo.attributes.position.count);
    for (let i = 0; i < along.length; i += 1) along[i] = Math.floor(i / 7) / 32;
    geo.setAttribute("along", new BufferAttribute(along, 1));
    return hex === undefined ? bare(geo) : paint(geo, hex);
  };
  const corners = [
    [-RING, -RING],
    [RING, -RING],
    [RING, RING],
    [-RING, RING],
  ];
  for (let i = 0; i < 4; i += 1) {
    const [a, b] = [corners[i], corners[(i + 1) % 4]];
    for (const [y, hex] of ROPES) {
      solid.push(span(a, b, y, 0.032, hex));
      outline.push(span(a, b, y, 0.032 + OUTLINE));
    }
  }
  return [mergeGeometries(solid), mergeGeometries(outline)];
};

// The truss, its lamps and the scoreboard, in the rig's own frame: x to your
// right, y up from the truss, z toward you. Sizes follow the SVG rig.
const LAMPS = [-192, -122, 122, 192].map(u);
export const LENS_Y = -u(40);
const BOARD = { y: -u(16 + 44), w: u(200), h: u(88) };

const buildRig = () => {
  const solid = [];
  const outline = [];
  piece(solid, outline, (t) => new BoxGeometry(u(560) + 2 * t, u(16) + 2 * t, 0.12 + 2 * t).translate(0, u(8), 0), HEX.sunken);
  for (let i = 0; i < 14; i += 1) {
    const x = u(440 + i * 40 + 20 - 720);
    for (const lean of [-1, 1]) {
      const bar = new BoxGeometry(u(26), 0.012, 0.01).rotateZ(-lean * Math.atan2(16, 20)).translate(x + (lean * u(20)) / 2, u(8), 0.062);
      solid.push(paint(bar, HEX.rule));
    }
  }
  for (const x of [-260, 260]) solid.push(paint(new BoxGeometry(0.014, 10, 0.014).translate(u(x), 5, 0), HEX.ink));
  for (const x of [-70, 70]) solid.push(paint(new BoxGeometry(0.012, u(16), 0.012).translate(u(x), -u(8), 0), HEX.ink));
  for (const x of LAMPS) {
    solid.push(paint(new BoxGeometry(0.012, u(10), 0.012).translate(x, -u(5), 0), HEX.ink));
    piece(solid, outline, (t) => new CylinderGeometry(u(18) + t, u(30) + t, u(30) + 2 * t, 16).translate(x, -u(25), 0), HEX.sunken);
    // The face you see from below is the lens: the cylinder's bottom cap.
    const housing = solid.at(-1);
    const { start, count } = housing.groups[2];
    const lamp = color(HEX.lamp);
    for (let i = start; i < start + count; i += 1) housing.attributes.color.setXYZ(housing.index.array[i], lamp.r, lamp.g, lamp.b);
  }
  piece(solid, outline, (t) => new BoxGeometry(BOARD.w + 2 * t, BOARD.h + 2 * t, 0.06 + 2 * t).translate(0, BOARD.y, 0), HEX.ground);
  return [mergeGeometries(solid), mergeGeometries(outline)];
};

// The canvas: a texture drawn once, with the centre mark, scuffs and the apron edge.
const SCUFFS = [
  [-1.9, 0.6, 0.3, 0.4], [1.2, 1.4, 0.45, -0.3], [0.4, -1.7, 0.25, 0.9], [-0.8, 2.1, 0.5, 0.1],
  [2.2, -0.9, 0.35, 1.3], [-2.4, -1.8, 0.28, -0.7], [1.9, 2.4, 0.3, 0.5], [-1.3, -0.4, 0.22, 2.1],
  [0.9, 0.3, 0.18, -1.1], [-0.2, 1.1, 0.26, 0.7], [2.7, 0.9, 0.2, -0.2], [-2.8, 0.2, 0.24, 1.6],
];
const floorTexture = (anisotropy) => {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  const px = (m) => (m / (APRON * 2)) * size;
  const at = (m) => px(m + APRON);
  // The SVG floor: canvas under 30% ink.
  g.fillStyle = css(HEX.canvas);
  g.fillRect(0, 0, size, size);
  g.fillStyle = "rgb(26 13 16 / 0.3)";
  g.fillRect(0, 0, size, size);
  g.strokeStyle = "rgb(26 13 16 / 0.09)";
  g.lineWidth = px(0.05);
  g.beginPath();
  g.arc(at(0), at(0), px(0.3), 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "rgb(26 13 16 / 0.1)";
  for (const [x, z, r, a] of SCUFFS) {
    g.beginPath();
    g.ellipse(at(x), at(z), px(r), px(r * 0.16), a, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "rgb(26 13 16 / 0.12)";
  g.lineWidth = px(0.03);
  g.strokeRect(at(-RING), at(-RING), px(RING * 2), px(RING * 2));
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = anisotropy;
  return texture;
};

// A head and shoulders running down behind the rows in front, like the SVG crowd.
const person = (r) => {
  const head = new Shape().absarc(0, 0, r, 0, Math.PI * 2);
  const w = 1.75 * r;
  const body = new Shape()
    .moveTo(-w, -1.8)
    .lineTo(-w, -1.7 * r)
    .quadraticCurveTo(-w, -0.9 * r, 0, -0.9 * r)
    .quadraticCurveTo(w, -0.9 * r, w, -1.7 * r)
    .lineTo(w, -1.8)
    .closePath();
  return bare(new ShapeGeometry([head, body], 6));
};

// Three rows round all four sides, far to near in the SVG's order of fills:
// the nearest row darkest against the haze, the farthest closest to it.
export const ROWS = [
  { reach: 4.4, y: 0.5, hex: HEX.ink, rise: 0.12 },
  { reach: 5.8, y: 1.15, hex: 0x450f17, rise: 0.17 },
  { reach: 7.2, y: 1.8, hex: 0x372326, rise: 0.24 },
];
const SIZES = [1, 0.88, 1.08, 0.94, 1.02, 0.9];
const LIFTS = [0, 0.05, -0.04, 0.02, -0.015, 0.045];
const SEAT = 0.62;

// Seats along a square loop: position and which way they face (toward the ring).
const seats = (reach) => {
  const list = [];
  const per = Math.floor((reach * 2) / SEAT);
  for (let side = 0; side < 4; side += 1) {
    const turn = (side * Math.PI) / 2;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    for (let i = 0; i < per; i += 1) {
      const along = -reach + SEAT * (i + 0.5) + ((i * 7) % 3) * 0.05;
      // Side 0 sits on the far side (z = -reach) facing +z; the rest turn with it.
      list.push({ x: along * cos - reach * sin, z: -along * sin - reach * cos, turn });
    }
  }
  return list;
};

const buildCrowd = () =>
  ROWS.map((row, r) => {
    const list = seats(row.reach);
    const mesh = new InstancedMesh(person(0.17), new MeshBasicMaterial({ color: color(row.hex) }), list.length);
    const dummy = new Object3D();
    list.forEach(({ x, z, turn }, i) => {
      const k = (i + r * 2) % 6;
      dummy.position.set(x, row.y + LIFTS[k], z);
      dummy.rotation.set(0, turn, 0);
      dummy.scale.setScalar(SIZES[k]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.userData.row = row;
    return mesh;
  });

// Smoke hanging between the rows: open boxes you sit inside.
const buildHaze = () =>
  [
    [5.1, 0.07],
    [6.5, 0.06],
  ].map(([reach, opacity]) => {
    const walls = [0, 1, 2, 3].map((side) =>
      bare(new PlaneGeometry(reach * 2, 12).translate(0, 4.5, -reach).rotateY((side * Math.PI) / 2)),
    );
    const mesh = new Mesh(
      mergeGeometries(walls),
      new MeshBasicMaterial({ color: color(HEX.haze), transparent: true, opacity, depthWrite: false, side: DoubleSide }),
    );
    mesh.renderOrder = 1;
    return mesh;
  });

// Camera flashes in the crowd: where along the loop (0 to 1), row, size, cycle offset, seconds per cycle.
const FLASHES = [
  [0.03, 1, 1.1, 0.1, 2.3], [0.14, 0, 0.8, 0.55, 3.1], [0.25, 2, 1.4, 0.8, 2.7], [0.33, 1, 1, 0.3, 3.4],
  [0.42, 0, 0.8, 0.7, 2.1], [0.52, 2, 1.3, 0.05, 3], [0.62, 1, 1.1, 0.45, 2.5], [0.72, 0, 0.9, 0.9, 3.6],
  [0.8, 2, 1.2, 0.65, 2.2], [0.91, 1, 1, 0.2, 2.9], [0.07, 2, 1, 0.35, 2.6], [0.11, 1, 0.9, 0.75, 3.3],
  [0.19, 0, 1.2, 0.15, 2.4], [0.88, 0, 1.1, 0.5, 2.8], [0.95, 2, 0.9, 0.85, 3.2], [0.58, 0, 1, 0.6, 2.6],
];
const flashSpot = ([along, row]) => {
  const { reach, y } = ROWS[row];
  const t = (along * 4) % 4;
  const side = Math.floor(t);
  const s = (t - side) * 2 * reach - reach;
  const turn = (side * Math.PI) / 2;
  return [s * Math.cos(turn) - reach * Math.sin(turn), y + 0.32, -s * Math.sin(turn) - reach * Math.cos(turn)];
};

const flashMaterial = () =>
  new ShaderMaterial({
    uniforms: { focal: { value: 1 }, tint: { value: color(HEX.lamp) } },
    vertexShader: `
      attribute float glow;
      attribute float size;
      uniform float focal;
      varying float vGlow;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vGlow = glow;
        gl_PointSize = glow > 0.0 ? size * focal / -view.z : 0.0;
        gl_Position = projectionMatrix * view;
      }`,
    // The SVG sparkle (a star of four parabolas) over a faint round glow.
    fragmentShader: `
      uniform vec3 tint;
      varying float vGlow;
      void main() {
        vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
        float star = step(sqrt(p.x) + sqrt(p.y), 0.8165);
        float disc = step(dot(p, p), 1.0) * 0.25;
        float a = max(star, disc) * vGlow;
        if (a <= 0.0) discard;
        gl_FragColor = vec4(tint, a);
      }`,
    transparent: true,
    depthWrite: false,
  });

const buildFlashes = () => {
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(FLASHES.flatMap(flashSpot)), 3));
  geo.setAttribute("glow", new BufferAttribute(new Float32Array(FLASHES.length), 1));
  geo.setAttribute("size", new BufferAttribute(new Float32Array(FLASHES.map((f) => f[2] * 0.42)), 1));
  const points = new Points(geo, flashMaterial());
  points.frustumCulled = false;
  points.renderOrder = 9;
  return points;
};

// Light from the lamps: an elliptical frustum from the lamp row to the floor,
// reshaped as the cone narrows and as he drifts. Wide along the row of lamps.
const SEGMENTS = 28;
const coneGeometry = () => {
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array((SEGMENTS + 1) * 2 * 3), 3));
  const index = [];
  for (let i = 0; i < SEGMENTS; i += 1) {
    const [a, b, c, d] = [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 3];
    index.push(a, b, c, b, d, c);
  }
  geo.setIndex(index);
  return geo;
};
// top, bottom: [x, y, rx, rz]. tilt: radians, swung on screen about the top.
export const shapeCone = (mesh, top, bottom, tilt = 0) => {
  const p = mesh.geometry.attributes.position;
  const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
  for (let i = 0; i <= SEGMENTS; i += 1) {
    const a = (i / SEGMENTS) * Math.PI * 2;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    p.setXYZ(i * 2, top[0] + top[2] * ca, top[1], top[3] * sa);
    const [x, y] = [bottom[0] + bottom[2] * ca - top[0], bottom[1] - top[1]];
    p.setXYZ(i * 2 + 1, top[0] + x * cos + y * sin, top[1] - x * sin + y * cos, bottom[3] * sa);
  }
  p.needsUpdate = true;
  mesh.geometry.computeBoundingSphere();
};

const glowing = (hex, opacity, order, geometry) => {
  const mesh = new Mesh(
    geometry,
    new MeshBasicMaterial({ color: color(hex), transparent: true, opacity, depthWrite: false, side: DoubleSide }),
  );
  mesh.renderOrder = order;
  return mesh;
};

const disc = () => new CircleGeometry(1, 48).rotateX(-Math.PI / 2);

// The board face, redrawn only when the clock or the round changes.
const boardFace = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 225;
  const texture = new CanvasTexture(canvas);
  const mesh = new Mesh(new PlaneGeometry(BOARD.w, BOARD.h).translate(0, BOARD.y, 0.031), new MeshBasicMaterial({ map: texture }));
  let shown = null;
  const write = (clock, round) => {
    if (`${round} ${clock}` === shown) return;
    shown = `${round} ${clock}`;
    const g = canvas.getContext("2d");
    const k = canvas.width / 200;
    const fonts = getComputedStyle(document.documentElement);
    g.fillStyle = css(HEX.ground);
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = css(HEX.rule);
    g.lineWidth = 3 * k;
    g.beginPath();
    g.roundRect(10 * k, 10 * k, 180 * k, 68 * k, 5 * k);
    g.stroke();
    g.textAlign = "center";
    g.fillStyle = css(HEX.muted);
    g.font = `${15 * k}px ${fonts.getPropertyValue("--font-mono")}`;
    g.letterSpacing = `${3 * k}px`;
    g.fillText(`ROUND ${round}`, 100 * k, 31 * k);
    g.fillStyle = css(HEX.white);
    g.font = `700 ${50 * k}px ${fonts.getPropertyValue("--font-heading")}`;
    g.letterSpacing = "0px";
    g.fillText(clock, 100 * k, 74 * k);
    texture.needsUpdate = true;
  };
  return { mesh, write };
};

// The rope shiver: a vertex shader patch shared by the ropes and their outline.
export const sway = { wobble: { value: 0 }, time: { value: 0 } };
const wobbly = (material) => {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, sway);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float along;\nuniform float wobble;\nuniform float time;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float swing = wobble * wobble * sin(3.14159 * along);
        transformed.y += swing * 0.07 * sin(time * 47.0 + along * 11.0);
        transformed.xz += swing * 0.035 * sin(time * 31.0 + along * 7.0);`,
      );
  };
  return material;
};

export const buildHall = (anisotropy) => {
  const world = new Group();
  const floor = new Mesh(
    new PlaneGeometry(APRON * 2, APRON * 2).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: floorTexture(anisotropy) }),
  );
  const [ring, ringLines] = buildRing();
  const [ropes, ropeLines] = buildRopes();
  const crowd = buildCrowd();
  const haze = buildHaze();
  const flashes = buildFlashes();
  const solids = {
    floor: floor.material,
    ring: flat(),
    ropes: wobbly(flat()),
  };
  world.add(
    floor,
    new Mesh(ring, solids.ring),
    new Mesh(ringLines, hull()),
    new Mesh(ropes, solids.ropes),
    new Mesh(ropeLines, wobbly(hull())),
    ...crowd,
    ...haze,
    flashes,
  );

  // The rig turns with you, so the clock always faces you, and carries the light.
  const rig = new Group();
  const [rigSolid, rigLines] = buildRig();
  const board = boardFace();
  const cones = {
    wide: glowing(HEX.lamp, 0.08, 6, coneGeometry()),
    tight: glowing(HEX.lamp, 0.07, 6, coneGeometry()),
    gold: glowing(HEX.gold, 0.2, 7, coneGeometry()),
  };
  // The pool on the canvas, raised a hair off it to stay on top.
  const pool = {
    spill: glowing(HEX.lamp, 0.12, 2, disc()),
    edge: glowing(HEX.rule, 0.5, 3, new RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2)),
    fill: glowing(HEX.lamp, 0.4, 4, disc()),
    gold: glowing(HEX.gold, 0.45, 5, disc()),
  };
  const light = new Group();
  light.add(...Object.values(cones), ...Object.values(pool));
  rig.add(new Mesh(rigSolid, flat()), new Mesh(rigLines, hull()), board.mesh, light);

  return {
    world,
    rig,
    light,
    cones,
    pool,
    board,
    crowd,
    flashes,
    flashData: FLASHES,
    // Darkened together on a tell, like the SVG's ground-coloured veil.
    veiled: [solids.floor, solids.ring, solids.ropes, ...crowd.map((m) => m.material), ...haze.map((m) => m.material)],
  };
};
