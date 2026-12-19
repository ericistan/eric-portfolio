// One Rive runtime and one fetch of /rive/sparring.riv for everything Rive
// draws in the fight (the fighter and your gloves). Loaded on first use only,
// so the prerendered page never touches it.
const SRC = "/rive/sparring.riv";

let loading = null;
export const loadRive = () =>
  (loading ??= Promise.all([import("@rive-app/canvas-lite"), import("@rive-app/canvas-lite/rive.wasm?url")])
    .then(async ([rive, wasm]) => {
      rive.RuntimeLoader.setWasmUrl(wasm.default);
      const file = new rive.RiveFile({ src: SRC });
      await file.init();
      // The page keeps one hold on the file, so a rig coming and going never frees it.
      file.getInstance();
      const runtime = await rive.RuntimeLoader.awaitInstance();
      return { rive, file, runtime };
    })
    .catch((error) => {
      loading = null;
      throw error;
    }));
