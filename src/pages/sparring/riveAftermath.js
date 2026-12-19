import { FIGHTER, STANDS, compose, translate, worldMatrix } from "./view";

// What each exchange leaves in the air, a stage layer (RiveStage) between him
// and your gloves. Each effect is a small artboard with a one-shot timeline
// that Rive plays on the fight's own clock, so hit-stop holds it mid-flight;
// this only decides when and where, from the fight's state rather than its
// events, so a frame React skips loses nothing.
//
// Artboards:
//   Spray  sweat flying off his head on a clean hit, timeline "go": a fan of
//          droplets from (40, 150) out to the right, catching the lamp
//   Puff   a burst of dust, timeline "go". Flattened and doubled, it is the
//          canvas dust when he goes down. Nothing puffs off a blocked punch:
//          a cloud on every exchange was too much
//
// The smear behind a hook or an uppercut is the Glove rig’s own (riveGloves.js).
//
// With reduced motion nothing flies: no spray, no dust.

const SPRAY = { origin: [40, 150], jab: [0.8, -0.3], cross: [0.95, -0.2], hook: [1.3, 0.05], uppercut: [1.2, -1.05] }; // size, turn (radians)
const PUFF = { origin: [150, 150] };
const DOWN = 0.24; // seconds after he goes down that he hits the canvas

// The stage's cover fit, in device pixels: ring units on screen to the canvas.
const cover = (half, dpr) => [half.scale * dpr, 0, 0, half.scale * dpr, (half.w - 720) * half.scale * dpr, (half.h - 450) * half.scale * dpr];
// Artboard units to ring units: origin to point p, turned, scaled (sx may be negative to mirror).
const place = (p, origin, turn, sx, sy) => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return compose([c * sx, s * sx, -s * sy, c * sy, p[0], p[1]], translate(-origin[0], -origin[1]));
};

// Where his head is in the ring, before your own head moves it.
const headOf = (v) => [FIGHTER.x + v.at + v.drawn.head[0] * FIGHTER.scale, FIGHTER.y + v.drawn.head[1] * FIGHTER.scale];

// A few copies of one artboard, each playing its own timeline, so effects can overlap.
const pool = (source, runtime, name, count, timelines) =>
  Array.from({ length: count }, () => {
    const artboard = source.artboardByName(name);
    const anims = Object.fromEntries(
      timelines.map((t) => {
        const timeline = artboard.animationByName(t);
        return [t, { instance: new runtime.LinearAnimationInstance(timeline, artboard), length: timeline.duration / timeline.fps }];
      }),
    );
    return { artboard, anims, playing: null, world: false, matrix: null };
  });

// Start an effect on the copy that has been playing longest. world: the matrix
// is in the ring, so your head's lean and shake carry it; otherwise on screen.
const fire = (copies, timeline, matrix, world) => {
  const free = copies.find((c) => !c.playing) ?? copies.reduce((a, b) => (a.playing.instance.time >= b.playing.instance.time ? a : b));
  free.playing = free.anims[timeline];
  free.playing.instance.time = 0;
  free.matrix = matrix;
  free.world = world;
};

const play = (copies, dt, screen, ring, drawAt) => {
  for (const c of copies) {
    if (!c.playing) continue;
    const { instance, length } = c.playing;
    instance.advance(dt);
    instance.apply(1);
    c.artboard.advance(dt);
    drawAt(c.artboard, compose(c.world ? ring : screen, c.matrix));
    if (instance.time >= length) c.playing = null;
  }
};

export const makeAftermath = (source, runtime) => {
  const sprays = pool(source, runtime, "Spray", 2, ["go"]);
  const puffs = pool(source, runtime, "Puff", 2, ["go"]);
  let seen = {};

  return {
    draw({ v, f, half, dpr, dt, reduced, figure, drawAt }) {
      const p = f.punching;
      const was = seen;
      // Your punch landed clean: sweat flies off the side it hit, away from the fist.
      if (!reduced && was.lands && (p !== was.punch || !p?.lands)) {
        const [size, turn] = SPRAY[was.punch.type] ?? SPRAY.jab;
        const side = was.punch.hand === "left" ? 1 : -1;
        fire(sprays, "go", place(headOf(v), SPRAY.origin, turn * side, size * side, size), true);
      }
      // Down on the canvas: dust kicked out either side of him.
      const fallen = f.result === "down" && f.t >= DOWN;
      if (!reduced && fallen && !was.dusted) {
        for (const side of [-1, 1]) fire(puffs, "go", place([STANDS[0] + v.at + side * 70, STANDS[1] - 10], PUFF.origin, 0, 1.5 * side, 0.55), true);
      }
      seen = { punch: p, lands: p?.lands, dusted: fallen };

      if (figure <= 0) return;
      const screen = cover(half, dpr);
      const ring = compose(screen, worldMatrix(v));
      play(sprays, dt, screen, ring, drawAt);
      play(puffs, dt, screen, ring, drawAt);
    },
    delete() {
      for (const c of [...sprays, ...puffs]) {
        for (const a of Object.values(c.anims)) a.instance.delete();
        c.artboard.delete();
      }
    },
  };
};
