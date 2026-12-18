import { LinearSRGBColorSpace, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { compose } from "../view.js";
import { LENS, FOCAL, footOf, lensFor, trussHeight } from "./lens.js";
import { HEX, LENS_Y, buildHall, color, shapeCone, sway } from "./scene.js";

// The 3D hall behind the fighter. Takes the same numbers as the SVG Ring and
// draws one frame per call; it has no loop of its own, so it stops whenever
// the fight's loop stops (paused, hidden tab).

const NEAR = 0.05;
const FAR = 80;

// The cone and pool, in ring units at zoom 1 as the SVG draws them.
const CONE = { top: 220, bottom: 330, narrow: 110 };
const DEPTH = 0.52; // the pool is this much shallower than it is wide: the lamps hang in a row

export const createHall = (canvas, { onLost, onRestored }) => {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const renderer = new WebGLRenderer({ canvas, antialias: ratio < 2, powerPreference: "high-performance" });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setPixelRatio(ratio);
  renderer.setClearColor(color(HEX.ground));

  const hall = buildHall(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const scene = new Scene();
  scene.add(hall.world, hall.rig);
  for (const m of hall.veiled) m.userData.base = m.color.clone();
  const camera = new PerspectiveCamera();

  let toScreen = [1, 0, 0, 1, 0, 0];
  let last = null;
  let veil = -1;
  let shape = "";
  const foot = new Vector3();

  // The canvas covers the stage like the SVG's "xMidYMid slice": work out how
  // much of the 1440 x 900 ring shows, and map ring units to clip space.
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const scale = Math.max(w / 1440, h / 900);
    const [hw, hh] = [w / scale / 2, h / scale / 2];
    toScreen = [1 / hw, 0, 0, -1 / hh, -720 / hw, 450 / hh];
    hall.flashes.material.uniforms.focal.value = FOCAL * scale * renderer.getPixelRatio();
    if (last) draw(last);
  };

  const draw = (props) => {
    last = props;
    const { camera: lean, zoom, shake, pan = 0, rig, light, flash, clock, at = 0, wobble = 0, time = 0, reduced } = props;
    const { head, ring } = lensFor({ camera: lean, zoom, offset: shake, pan, at });

    // A pinhole camera whose picture then goes through the same 2D steps as the fighter.
    camera.position.set(...head.position);
    camera.rotation.set(0, head.turn, 0);
    const [a, b, c, d, e, f] = compose(toScreen, ring);
    camera.projectionMatrix.set(a, c, -e, 0, b, d, -f, 0, 0, 0, -(FAR + NEAR) / (FAR - NEAR), (-2 * FAR * NEAR) / (FAR - NEAR), 0, 0, -1, 0);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    foot.set(...footOf(head, at));

    // The rig hangs over him and turns with you; the light follows his drift.
    const truss = trussHeight(rig);
    hall.rig.position.y = truss;
    hall.rig.rotation.y = head.turn;
    const drift = at / LENS.perMetre;
    const width = (CONE.bottom - CONE.narrow * light.tell) / LENS.perMetre;
    const sweep = reduced ? 0 : (1 - light.open) * 0.42;
    const key = [truss, drift, width, light.open > 0.01 && sweep].join();
    if (key !== shape) {
      shape = key;
      const floor = 0.004 - truss;
      const top = (k) => [0, LENS_Y, (CONE.top / LENS.perMetre) * k, 0.12 * k];
      const bottom = (k) => [drift, floor, width * k, width * DEPTH * k];
      shapeCone(hall.cones.wide, top(1), bottom(1));
      shapeCone(hall.cones.tight, top(0.62), bottom(0.62));
      shapeCone(hall.cones.gold, top(0.8), bottom(0.8), sweep);
      const lay = (mesh, k, lift) => {
        mesh.position.set(drift, floor + lift, 0);
        mesh.scale.set(width * k, 1, width * DEPTH * k);
      };
      lay(hall.pool.spill, 1.9, 0);
      lay(hall.pool.edge, 1.02, 0.001);
      lay(hall.pool.fill, 0.9, 0.002);
      lay(hall.pool.gold, 0.8, 0.003);
    }
    hall.cones.gold.visible = light.open > 0.01;
    hall.pool.gold.visible = light.open > 0.01;
    hall.cones.gold.material.opacity = 0.2 * light.open;
    hall.pool.gold.material.opacity = 0.45 * light.open;

    // The hall dims under a veil of ground colour while he shows a tell.
    if (light.tell !== veil) {
      veil = light.tell;
      for (const m of hall.veiled) m.color.copy(m.userData.base).multiplyScalar(1 - 0.34 * veil);
    }
    for (const row of hall.crowd) row.position.y = row.userData.row.rise * light.open;

    // Camera flashes, held back during a tell, rising with the crowd while he's open.
    const glow = hall.flashes.geometry.attributes.glow;
    const spots = hall.flashes.geometry.attributes.position;
    hall.flashData.forEach(([, row, , offset, period], i) => {
      const phase = (flash / period + offset) % 1;
      glow.array[i] = reduced || phase >= 0.05 ? 0 : (1 - phase / 0.05) * (1 - light.tell);
      spots.setY(i, hall.crowd[row].userData.row.y + 0.32 + hall.crowd[row].position.y);
    });
    glow.needsUpdate = true;
    spots.needsUpdate = true;

    sway.wobble.value = reduced ? 0 : wobble;
    sway.time.value = time;
    hall.board.write(clock);
    renderer.render(scene, camera);
  };

  // Where the floor under his feet lands on screen, in CSS pixels, by the very
  // matrices that drew the frame. For the planting check.
  const probe = () => {
    const p = foot.clone().project(camera);
    return [((p.x + 1) / 2) * canvas.clientWidth, ((1 - p.y) / 2) * canvas.clientHeight];
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const lost = () => onLost();
  const restored = () => {
    veil = -1;
    shape = "";
    onRestored();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);

  return {
    draw,
    probe,
    info: () => ({ ...renderer.info.render }),
    // Compiles every shader off the main thread where the browser allows, then draws once.
    warm: async (props) => {
      await renderer.compileAsync(scene, camera);
      await document.fonts?.ready;
      draw(props);
    },
    dispose: () => {
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
};
