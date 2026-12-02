import { createLocalStorage } from "./local-storage.js";
/**
 * WeChat Mini Game platform primitives for V12.8.0 migration.
 * This module is infrastructure only; it does not emulate browser DOM.
 */
const wxApi = typeof wx !== "undefined" ? wx : null;

export function createPlatform(canvas) {
  const info = wxApi?.getSystemInfoSync?.() || {};
  const pixelRatio = Math.max(1, Math.min(3, info.pixelRatio || 1));
  const width = info.screenWidth || info.windowWidth || 375;
  const height = info.screenHeight || info.windowHeight || 667;

  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  const ctx = canvas.getContext("2d");
  ctx.scale(pixelRatio, pixelRatio);

  // Capture native frame APIs before the browser bridge installs its own
  // requestAnimationFrame wrapper; otherwise platform.raf would recurse.
  const nativeNow = typeof globalThis.performance?.now === "function"
    ? globalThis.performance.now.bind(globalThis.performance) : null;
  const nativeRaf = typeof globalThis.requestAnimationFrame === "function"
    ? globalThis.requestAnimationFrame.bind(globalThis) : null;
  const nativeCaf = typeof globalThis.cancelAnimationFrame === "function"
    ? globalThis.cancelAnimationFrame.bind(globalThis) : null;
  const now = () => nativeNow ? nativeNow() : Date.now();

  const raf = (fn) => {
    if (nativeRaf) return nativeRaf(fn);
    return setTimeout(() => fn(now()), 16);
  };
  const caf = (id) => {
    if (nativeCaf) nativeCaf(id);
    else clearTimeout(id);
  };
  const createCanvas = () => {
    try {
      const offscreen = wxApi?.createOffscreenCanvas?.({ type: "2d" });
      if (offscreen) return offscreen;
    } catch (_) {}
    try {
      const fallback = wxApi?.createCanvas?.();
      if (fallback) return fallback;
    } catch (_) {}
    throw new Error("当前微信小游戏环境不支持创建离屏 Canvas");
  };

  const storage = createLocalStorage(wxApi);
  // Alias deliberately matches the browser Web Storage API used by original save code.
  const localStorage = storage;

  const lifecycle = {
    onShow: [],
    onHide: [],
    addShow(fn) { this.onShow.push(fn); },
    addHide(fn) { this.onHide.push(fn); }
  };
  wxApi?.onShow?.((res) => lifecycle.onShow.forEach(fn => fn(res)));
  wxApi?.onHide?.((res) => lifecycle.onHide.forEach(fn => fn(res)));

  const touch = { start: [], move: [], end: [], cancel: [] };
  const bindTouch = (kind, handlers) => {
    const method = {
      start: "onTouchStart", move: "onTouchMove",
      end: "onTouchEnd", cancel: "onTouchCancel"
    }[kind];
    wxApi?.[method]?.((event) => handlers.forEach(fn => fn(event)));
  };
  Object.keys(touch).forEach(kind => bindTouch(kind, touch[kind]));

  return {
    wx: wxApi, canvas, ctx, width, height, pixelRatio,
    now, raf, caf, storage, localStorage, lifecycle, touch,
    onTouchStart(fn) { touch.start.push(fn); },
    onTouchMove(fn) { touch.move.push(fn); },
    onTouchEnd(fn) { touch.end.push(fn); },
    onTouchCancel(fn) { touch.cancel.push(fn); },
    vibrateShort() { wxApi?.vibrateShort?.({ type: "light" }); },
    safeArea: info.safeArea || { left: 0, top: 0, right: width, bottom: height },
    createCanvas,
    createImage() { return canvas.createImage(); }
  };
}

export function loadImage(platform, relativePath) {
  return new Promise((resolve, reject) => {
    const image = platform.createImage();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = relativePath;
  });
}
