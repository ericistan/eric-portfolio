// The lens, the top stage layer (RiveStage): drawn last, over your gloves, in
// screen space, so the whole picture reads as one piece. The HUD, stamps and
// prompts are DOM above it.
//
// "Lens" (1000 x 1000, stretched over the canvas at any aspect): the vignette,
// always on, and the grade, from view model "Lens":
//   wash       number  0 to 1, red at the edges after you are hit
//   warm       number  0 to 1, a warm lift while he is open
//   rushLeft   number  0 to 1, streaks at the left edge as his punch whips past your slip
//   rushRight  number  0 to 1, the same at the right edge
// "Grain" (128 x 128 of tileable noise): film grain, tiled at about one speck
// per CSS pixel and moved to a new spot 24 times a second of fight clock;
// still with reduced motion.

const TILE = 128;
const GRAIN_RATE = 24;

export const makeLens = (source) => {
  const lens = source.artboardByName("Lens");
  const vm = source.viewModelByName("Lens").defaultInstance();
  lens.bindViewModelInstance(vm);
  const inputs = Object.fromEntries(["wash", "warm", "rushLeft", "rushRight"].map((k) => [k, vm.number(k)]));
  const grain = source.artboardByName("Grain");
  grain.advance(0);
  let clock = 0;
  let spot = [0, 0];

  return {
    draw({ v, f, half, dpr, dt, reduced, drawAt }) {
      const [w, h] = [half.w * 2 * half.scale * dpr, half.h * 2 * half.scale * dpr];
      const rush = v.rush > 0 ? v.rush : 0;
      // His punch passes on the side you slipped away from.
      const from = f.slip?.kind === "slipLeft" ? "rushRight" : "rushLeft";
      const next = { wash: v.wash, warm: v.light.open, rushLeft: 0, rushRight: 0, [from]: rush };
      for (const k in next) if (inputs[k].value !== next[k]) inputs[k].value = next[k];
      lens.advance(0);
      drawAt(lens, [w / 1000, 0, 0, h / 1000, 0, 0]);

      if (!reduced) {
        const was = Math.floor(clock * GRAIN_RATE);
        clock += dt;
        if (Math.floor(clock * GRAIN_RATE) !== was) spot = [Math.random() * TILE, Math.random() * TILE];
      }
      const k = dpr;
      const size = TILE * k;
      for (let y = -spot[1] * k; y < h; y += size) for (let x = -spot[0] * k; x < w; x += size) drawAt(grain, [k, 0, 0, k, x, y]);
    },
    delete() {
      lens.delete();
      grain.delete();
      vm.unref?.();
    },
  };
};
