# Handoff: Rive character in the tools boxes

Visual spec: Paper file "Eric · Portfolio redesign", board **Tools box · Rive characters**
(https://app.paper.design/file/01M97H3AV7EV167FNMGW3VVEDQ).

## What exists today

- `src/components/FallingText.jsx` takes a `figure` prop. When it's on, a stickman SVG stands in
  the box. On drop, `createFigure()` gives it a capsule body in the matter-js world. Pills collide
  with it, it can be knocked over, and a weak pull rights it again.
- On collision it sets `data-pose` to `hit` or `knocked` and a CSS variable `--fig-dir` (side of the
  hit). Poses are styled at the bottom of `src/index.css` (`.stickman`).
- Only the Design group turns it on (`figure: true` in `src/components/HomePage/TechStack.jsx`).
- Each box drops on its own click. Nothing moves before a click. Reduced motion: no physics, the
  figure stands in its idle pose.

## Split of responsibility

matter-js owns position and rotation. The `.riv` file owns only the pose. Never move or rotate the
Rive root.

## Rive file

- Artboard 72 × 152, character centred, feet on the bottom edge. Rendered at 36 × 76.
- Stroke `#DCE7E2`, accent `#5EF2B8` for effects only. Transparent background.
- Reactions under 400ms. Idle loops seamlessly and stays subtle. File under 50 KB, no rasters,
  no embedded fonts.
- Export to `public/rive/stickman.riv`.

State machine `Stickman`, inputs spelled exactly:

| Input       | Type          | Sent when                                                         |
| ----------- | ------------- | ----------------------------------------------------------------- |
| `hit`       | Trigger       | A pill hits it with relative speed above 1.5                      |
| `impact`    | Number 0–100  | Set just before `hit`. Below 60 plays Hit, 60 and up plays Knocked |
| `direction` | Number −1..1  | Side the hit came from (−1 left, 1 right). Blend, not two versions |
| `upright`   | Boolean       | Body within 15° of vertical and nearly still                      |
| `buried`    | Boolean       | Two or more pills resting on it                                   |
| `hover`     | Boolean       | Pointer over the box before the drop                              |

States: Idle (entry, breathing and blinking, also the reduced-motion pose) → Look up (`hover`) →
Hit or Knocked (`hit` + `impact`) → Dazed, get up (`upright` and not `buried`) → Idle.

## Code

1. Add `@rive-app/react-canvas-lite`. Load it only when the tools section is in view.
2. In `FallingText`, render the Rive canvas in place of the stickman SVG. Keep the SVG as the
   fallback while Rive loads, if it fails, and for reduced motion.
3. `hit`, `impact` and `direction` come from `react()` in `createFigure()`. Map relative speed to
   `impact` (about 1.5 → 0, 10+ → 100). Add `upright` and `buried` (check in `afterTick`, throttled)
   and `hover` (pointer events on the box before the drop).
4. Canvas stays `aria-hidden`. Run `npm run lint` and `npm run build`, then screenshot a drop.

## Characters being explored (one per box, pick later)

- **Design · Pen tool.** A vector pen nib with little legs and a bezier handle for arms; it draws
  as it reacts. Capsule body like the stickman. hover: handles lift like arms, nib tilts up.
  hit: handles snap out of line, an ink drop flicks off. knocked: falls on its side, leaves a
  scribble and splats. get up: draws a clean curve to stand back up. Alternates if it doesn't
  read: a paintbrush or a small easel canvas. (Paper plane was rejected.)
- **Build · Rubber duck.** Rubber duck debugging. Circle body, low centre of mass, rights itself.
  hover: head turns up, blinks. hit: squash and a squeak burst. knocked: belly up, × eyes.
  buried: only the beak pokes out.
- **AI · Agent bot.** Screen for a face, capsule body like the stickman. hover: eyes look up,
  antenna blinks. hit: screen glitches. knocked: × × eyes, then a loading spinner. get up: reboots
  with a ^ ^ face.

Each extra character is its own artboard in the same `.riv` file with the same six inputs, and a
per-group `figure` value in `TechStack.jsx` (for example `figure: "duck"`) that picks the artboard
and body shape.

## Constraints

- Commit, push or merge only when Eric asks.
- No em dashes in site copy.
