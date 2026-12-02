/**
 * V12.8.0 original gameplay bootstrap for WeChat Mini Game.
 * The original gameplay module is invoked only after the Canvas-backed DOM,
 * browser globals, image loader and touch bridge are ready.
 */
import { createPlatform } from "./wx-platform.js";
import { createOriginalShellRuntime } from "./original-shell-runtime.js";
import { startOriginalGame } from "../original/SG_V103_Play.runtime.js";

function loadAssetSubpackage(wxApi, name, onProgress) {
  if (typeof wxApi?.loadSubpackage !== "function") {
    throw new Error("当前微信小游戏环境不支持 loadSubpackage，无法加载原版美术资源包");
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = value => { if (!settled) { settled = true; resolve(value); } };
    const fail = error => { if (!settled) { settled = true; reject(error); } };
    try {
      const task = wxApi.loadSubpackage({ name, success: done, fail });
      task?.onProgressUpdate?.(event => onProgress?.(event));
      if (task && typeof task.then === "function") task.then(done, fail);
    } catch (error) {
      fail(error);
    }
  });
}

export async function bootOriginalGame(options = {}) {
  const wxApi = options.wxApi || globalThis.wx;
  if (!wxApi) throw new Error("WeChat Mini Game wx API is unavailable");
  await loadAssetSubpackage(
    wxApi,
    options.assetPackageName || "game-assets",
    options.onAssetPackageProgress
  );
  const canvas = options.canvas || wxApi.createCanvas?.();
  if (!canvas?.getContext) throw new Error("wx.createCanvas() did not return a 2D Canvas");

  const platform = options.platform || createPlatform(canvas);
  const runtime = createOriginalShellRuntime({
    canvas,
    platform,
    onAssetProgress: options.onAssetProgress,
    onAssetError: options.onAssetError || ((error, source) => {
      console.warn("[V12.8 asset]", source, error);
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
    await startOriginalGame();
    runtime.render(platform.now?.() ?? Date.now());
    return { canvas, platform, runtime, dispose };
  } catch (error) {
    const loadingText = runtime.document.getElementById("loadingText");
    if (loadingText) loadingText.textContent = "启动失败，请检查本地资源与运行环境";
    runtime.render();
    console.error("[V12.8 original game boot failed]", error);
    throw error;
  }
}
