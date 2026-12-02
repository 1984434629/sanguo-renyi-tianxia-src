/**
 * TapTap MiniGame bootstrap for 三国：仁义天下 V12.8.0.
 * Keeps the original HTML/CSS/gameplay module and swaps only platform APIs.
 */
import { createTapPlatform } from "./tap-platform.js";
import { createOriginalShellRuntime } from "./original-shell-runtime.js";
import { startOriginalGame } from "../original/SG_V103_Play.runtime.js";
import { loginTapTap } from "./taptap-auth.js";

export async function bootTapTapGame(options = {}) {
  const tapApi = options.tapApi || globalThis.tap;
  if (!tapApi) throw new Error("TapTap MiniGame global `tap` is unavailable");

  // The first Tap canvas is the screen canvas. Later canvases are off-screen targets.
  const canvas = options.canvas || tapApi.createCanvas?.();
  if (!canvas?.getContext) throw new Error("tap.createCanvas() failed");

  const platform = options.platform || createTapPlatform(canvas, tapApi);
  const runtime = createOriginalShellRuntime({
    canvas,
    platform,
    onAssetProgress: options.onAssetProgress,
    onAssetError: options.onAssetError || ((error, source) => {
      console.warn("[V12.8 TapTap asset]", source, error);
    }),
    onInvalidate: options.onInvalidate || (() => {})
  });

  const restoreGlobals = runtime.installGlobals(globalThis);
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    runtime.dispose();
    restoreGlobals?.();
  };

  try {
    await runtime.ready;

    // Non-blocking until the developer supplies an HTTPS auth endpoint.
    if (options.enableLogin !== false) {
      loginTapTap(tapApi, platform.localStorage).then(result => {
        if (result.state === "AUTH_ENDPOINT_REQUIRED") {
          console.warn("[TapTap] authEndpoint still needs configuration");
        }
      }).catch(error => console.warn("[TapTap] login did not complete", error));
    }

    await startOriginalGame();
    runtime.render(platform.now());
    return { canvas, platform, runtime, dispose };
  } catch (error) {
    const loadingText = runtime.document.getElementById("loadingText");
    if (loadingText) loadingText.textContent = "启动失败，请检查 TapTap 资源与运行环境";
    runtime.render();
    console.error("[V12.8 TapTap boot failed]", error);
    dispose();
    throw error;
  }
}
