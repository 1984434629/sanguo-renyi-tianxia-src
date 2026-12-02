import { createLocalStorage } from "./local-storage.js";

/**
 * TapTap MiniGame platform adapter for the original V12.8.0 Canvas/DOM runtime.
 * TapTap MiniGame has no browser BOM/DOM; the original game's DOM is supplied
 * by canvas-dom.js, while all device primitives come from the global tap API.
 */
export function createTapPlatform(canvas, tapApi = globalThis.tap) {
  if (!tapApi) throw new Error("TapTap MiniGame global `tap` is unavailable");
  if (!canvas?.getContext) throw new TypeError("tap.createCanvas() did not return a Canvas");

  const info = tapApi.getSystemInfoSync?.() || tapApi.getWindowInfo?.() || {};
  const logicalWidth = Number(info.screenWidth || info.windowWidth) || Number(canvas.width) || 375;
  const logicalHeight = Number(info.screenHeight || info.windowHeight) || Number(canvas.height) || 667;
  const inferredRatio = Number(info.pixelRatio) ||
    (Number(canvas.width) > logicalWidth ? Number(canvas.width) / logicalWidth : 1);
  const pixelRatio = Math.max(1, Math.min(3, inferredRatio || 1));
  const width = logicalWidth;
  const height = logicalHeight;

  // TapTap's first createCanvas() is the screen canvas. Later canvases are
  // used by the existing game as off-screen render targets.
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("TapTap Canvas 2D context is unavailable");
  if (pixelRatio !== 1) ctx.scale(pixelRatio, pixelRatio);

  const nativeNow = typeof globalThis.performance?.now === "function"
    ? globalThis.performance.now.bind(globalThis.performance) : null;
  const nativeRaf = typeof globalThis.requestAnimationFrame === "function"
    ? globalThis.requestAnimationFrame.bind(globalThis) : null;
  const nativeCaf = typeof globalThis.cancelAnimationFrame === "function"
    ? globalThis.cancelAnimationFrame.bind(globalThis) : null;
  const now = () => nativeNow ? nativeNow() : Date.now();
  const raf = fn => nativeRaf
    ? nativeRaf(fn)
    : setTimeout(() => fn(now()), 16);
  const caf = id => nativeCaf ? nativeCaf(id) : clearTimeout(id);

  const createCanvas = () => tapApi.createCanvas();
  const createImage = () => {
    if (typeof tapApi.createImage !== "function") {
      throw new Error("TapTap tap.createImage() is unavailable");
    }
    return tapApi.createImage();
  };

  const storage = createLocalStorage(tapApi);
  const lifecycle = { onShow: [], onHide: [] };
  lifecycle.addShow = fn => lifecycle.onShow.push(fn);
  lifecycle.addHide = fn => lifecycle.onHide.push(fn);
  tapApi.onShow?.(event => lifecycle.onShow.slice().forEach(fn => fn(event)));
  tapApi.onHide?.(event => lifecycle.onHide.slice().forEach(fn => fn(event)));

  const touch = { start: [], move: [], end: [], cancel: [] };
  const bindTouch = (name, key) => {
    tapApi[name]?.(event => touch[key].slice().forEach(fn => fn(event)));
  };
  bindTouch("onTouchStart", "start");
  bindTouch("onTouchMove", "move");
  bindTouch("onTouchEnd", "end");
  bindTouch("onTouchCancel", "cancel");

  let sharedAudioContext = null;
  const getAudioContext = () => {
    if (!sharedAudioContext && typeof tapApi.createWebAudioContext === "function") {
      sharedAudioContext = tapApi.createWebAudioContext();
    }
    return sharedAudioContext;
  };
  const audioBufferCache = new Map();

  function requestArrayBuffer(url) {
    return new Promise((resolve, reject) => {
      if (typeof tapApi.request !== "function") {
        reject(new Error("TapTap tap.request() is unavailable for audio loading"));
        return;
      }
      tapApi.request({
        url: String(url),
        responseType: "arraybuffer",
        success: response => resolve(response?.data),
        fail: reject
      });
    });
  }

  function decodeAudio(context, data) {
    return new Promise((resolve, reject) => {
      try {
        const result = context.decodeAudioData(data, resolve, reject);
        if (result && typeof result.then === "function") result.then(resolve, reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  function loadAudioBuffer(url) {
    const key = String(url);
    if (audioBufferCache.has(key)) return audioBufferCache.get(key);
    const task = (async () => {
      const context = getAudioContext();
      if (!context) throw new Error("TapTap WebAudio is unavailable");
      const bytes = await requestArrayBuffer(key);
      return decodeAudio(context, bytes);
    })();
    audioBufferCache.set(key, task);
    task.catch(() => audioBufferCache.delete(key));
    return task;
  }

  const safeArea = info.safeArea || {
    left: 0, top: 0, right: width, bottom: height
  };

  return {
    tap: tapApi,
    canvas, ctx, width, height, pixelRatio,
    now, raf, caf,
    storage, localStorage: storage,
    lifecycle, touch,
    safeArea,
    createCanvas,
    createImage,
    createAudioContext() {
      if (typeof tapApi.createWebAudioContext !== "function") {
        throw new Error("TapTap tap.createWebAudioContext() is unavailable");
      }
      return tapApi.createWebAudioContext();
    },
    createInnerAudioContext() {
      if (typeof tapApi.createInnerAudioContext !== "function") return null;
      // These are short combat SFX; TapTap recommends the WebAudio-backed
      // implementation for short, frequently played sounds.
      return tapApi.createInnerAudioContext({ useWebAudioImplement: true });
    },
    getAudioContext,
    loadAudioBuffer,
    onTouchStart(fn) { touch.start.push(fn); },
    onTouchMove(fn) { touch.move.push(fn); },
    onTouchEnd(fn) { touch.end.push(fn); },
    onTouchCancel(fn) { touch.cancel.push(fn); },
    vibrateShort() { tapApi.vibrateShort?.({ type: "light" }); }
  };
}
