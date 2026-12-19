// One Rive runtime and one fetch of /rive/sparring.riv for everything Rive
// draws in the fight. The WebGL2 build draws with the Rive Renderer, the only
// one that draws feathered (soft) edges. Loaded on first use only, so the
// prerendered page never touches it.
const SRC = "/rive/sparring.riv";

let loading = null;
export const loadRive = () =>
  (loading ??= Promise.all([
    import("@rive-app/webgl2"),
    import("@rive-app/webgl2/rive.wasm?url"),
    import("@rive-app/webgl2/rive_fallback.wasm?url"),
  ])
    .then(async ([rive, wasm, fallback]) => {
      rive.RuntimeLoader.setWasmUrl(wasm.default);
      rive.RuntimeLoader.setWasmFallbackUrl(fallback.default);
      const file = new rive.RiveFile({ src: SRC });
      await file.init();
      // The page keeps one hold on the file, so a stage coming and going never frees it.
      file.getInstance();
      const runtime = await rive.RuntimeLoader.awaitInstance();
      return { rive, file, runtime };
    })
    .catch((error) => {
      loading = null;
      throw error;
    }));
