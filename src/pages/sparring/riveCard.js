// The round card's art, a stage layer (RiveStage) under the lens: artboard
// "Card" (1000 x 320), a torn red band with speed streaks, timeline "in"
// (0.8 s) wiping in from the left, holding, and sliding off. The words stay
// DOM, above the canvas. Fight passes card: { t, box }: t, seconds into the
// card on the intro's own clock, the same one the DOM card eases on, so the
// band is set to that moment rather than played; box, where the DOM card sits
// in CSS pixels (cx, cy, w). With reduced motion the band just shows, still.

const MIDDLE = [500, 160];
const BAND = 880; // artboard units, the band's length
const COVER = 1.5; // the band runs this much longer than the card
const STILL = 0.55; // seconds into the timeline that shows the band held, with no streaks
const TILT = (-2 * Math.PI) / 180;

export const makeCard = (source, runtime) => {
  const artboard = source.artboardByName("Card");
  const timeline = artboard.animationByName("in");
  const anim = new runtime.LinearAnimationInstance(timeline, artboard);
  const length = timeline.duration / timeline.fps;

  return {
    draw({ card, dpr, reduced, drawAt }) {
      if (!card?.box || card.t <= 0 || card.t >= length) return;
      anim.time = reduced ? STILL : card.t;
      anim.apply(1);
      artboard.advance(0);
      const { cx, cy, w } = card.box;
      const k = ((w * COVER) / BAND) * dpr;
      const [c, s] = [Math.cos(TILT) * k, Math.sin(TILT) * k];
      drawAt(artboard, [c, s, -s, c, cx * dpr - c * MIDDLE[0] + s * MIDDLE[1], cy * dpr - s * MIDDLE[0] - c * MIDDLE[1]]);
    },
    delete() {
      anim.delete();
      artboard.delete();
    },
  };
};
