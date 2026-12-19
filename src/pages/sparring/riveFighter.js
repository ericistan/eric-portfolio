import { FIGHTER, STANDS, compose, translate, worldMatrix } from "./view";

// The Amateur and the shadow he casts, stage layers (RiveStage) from
// /rive/sparring.riv. view.js still picks the pose and keeps the clock: this
// only tells Rive which pose to move into, on the fight's own clock, so
// hit-stop and pause hold him still.
//
// View model contract ("Amateur"):
//   pose      number   index into POSES
//   circling  number   0 to 1, the shuffle shows from 0.35
//   calm      boolean  reduced motion: no idle bounce
//   lamp      number   0 to 1, how hard the lamp hits him: the rim tightens and brightens on a tell
//   gold      number   0 to 1, the rim turns gold while he is open
//   sweat     number   0 to 1, the sheen on his face as he tires
//   fade      number   0 to 1, how far he fades out (the double-vision copy after a hit, and walking back to his corner)
//
// "Shadow" is a plain artboard (no state machine): a soft pool and a tighter
// contact shadow, centred on the artboard, drawn under his feet. View model
// "Shadow": fade, 0 to 1, as he walks back to his corner.

const POSES = [
  "stance", "jabHead", "crossHead", "hookHead", "uppercutHead", "leadUppercutHead", "jabBody", "crossBody", "hookBody", "uppercutBody",
  "jab", "punch", "hook", "uppercut", "leadUppercut", "jabLow", "punchBody", "hookLow", "uppercutLow",
  "dodgeLeft", "dodgeRight", "hit", "hitRight", "open", "openRight", "blockLeft", "blockRight", "tired", "taunt", "down",
];
const BOX = [40, 20]; // where the 400 x 560 fighter box starts in the artboard
const SHADOW = { w: 480, h: 120, feet: 144 }; // the artboard, drawn for feet this far apart

// The stage's cover fit, in device pixels.
const cover = (half, dpr) => [half.scale * dpr, 0, 0, half.scale * dpr, (half.w - 720) * half.scale * dpr, (half.h - 450) * half.scale * dpr];

// Artboard units to device pixels: the cover fit, your head, then the fighter's box.
const fighterMatrix = (v, half, dpr, shift = [0, 0]) =>
  [
    cover(half, dpr),
    worldMatrix(v),
    translate(FIGHTER.x + v.at + shift[0], FIGHTER.y + shift[1]),
    [FIGHTER.scale, 0, 0, FIGHTER.scale, 0, 0],
    translate(-BOX[0], -BOX[1]),
  ].reduce(compose);

// Under the middle of his feet, on the floor, as wide as his stance.
const shadowMatrix = (v, half, dpr) => {
  const { fl, fr } = v.drawn;
  const middle = FIGHTER.x + v.at + ((fl[0] + fr[0]) / 2) * FIGHTER.scale;
  const wide = (Math.abs(fr[0] - fl[0]) + 120) / (SHADOW.feet + 120);
  return [
    cover(half, dpr),
    worldMatrix(v),
    translate(middle, STANDS[1]),
    [wide * FIGHTER.scale, 0, 0, FIGHTER.scale, 0, 0],
    translate(-SHADOW.w / 2, -SHADOW.h / 2),
  ].reduce(compose);
};

const sweatOf = (f) => Math.min(1, Math.max(0, (70 - f.him) / 50));

const rig = (source, runtime, model) => {
  const artboard = source.artboardByName("Amateur");
  const machine = new runtime.StateMachineInstance(artboard.stateMachineByName("Amateur"), artboard);
  const vm = model.defaultInstance();
  machine.bindViewModelInstance(vm);
  artboard.bindViewModelInstance(vm);
  const inputs = Object.fromEntries(["pose", "circling", "lamp", "gold", "sweat", "fade"].map((k) => [k, vm.number(k)]));
  inputs.calm = vm.boolean("calm");
  return { artboard, machine, vm, inputs, sent: {} };
};

const send = (r, next) => {
  for (const k in next) if (next[k] !== r.sent[k] && r.inputs[k]) r.inputs[k].value = next[k];
  r.sent = next;
};

export const makeFighter = (source, runtime) => {
  const model = source.viewModelByName("Amateur");
  // The second copy is the double vision after a hit, faded and offset.
  const [body, ghost] = [rig(source, runtime, model), rig(source, runtime, model)];

  return {
    draw({ v, f, half, dpr, dt, reduced, figure, drawAt }) {
      if (figure <= 0) return;
      const next = {
        pose: Math.max(0, POSES.indexOf(v.key)),
        circling: reduced ? 0 : v.stride,
        calm: reduced,
        lamp: v.light.tell,
        gold: v.light.open,
        sweat: sweatOf(f),
      };
      send(body, { ...next, fade: 1 - figure });
      send(ghost, { ...next, fade: 1 - v.ghost * 0.4 * figure });
      body.machine.advanceAndApply(dt);
      ghost.machine.advanceAndApply(dt);
      drawAt(body.artboard, fighterMatrix(v, half, dpr));
      if (v.ghost > 0) drawAt(ghost.artboard, fighterMatrix(v, half, dpr, [v.ghost * 34, -v.ghost * 10]));
    },
    delete() {
      for (const r of [body, ghost]) {
        r.machine.delete();
        r.vm.unref?.();
        r.artboard.delete();
      }
    },
  };
};

export const makeShadow = (source) => {
  const artboard = source.artboardByName("Shadow");
  const vm = source.viewModelByName("Shadow").defaultInstance();
  artboard.bindViewModelInstance(vm);
  const fade = vm.number("fade");
  return {
    draw({ v, half, dpr, figure, drawAt }) {
      if (figure <= 0) return;
      fade.value = 1 - figure;
      artboard.advance(0);
      drawAt(artboard, shadowMatrix(v, half, dpr));
    },
    delete() {
      artboard.delete();
      vm.unref?.();
    },
  };
};
