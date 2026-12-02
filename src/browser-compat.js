/**
 * V12.8.0 browser API compatibility bridge for WeChat Mini Game.
 *
 * This is deliberately an API bridge, not a fake DOM. It handles the original
 * source's image/audio/storage/frame APIs. DOM-backed screens still require
 * their own faithful Canvas UI implementation before the complete game can run.
 */
export function installBrowserCompat({ canvas, wxApi = wx, assetResolver = null } = {}) {
  const g = globalThis;
  const imageFactory = () => canvas.createImage();

  class MiniGameImage {
    constructor() {
      const img = imageFactory();
      return img;
    }
  }

  class MiniGameAudio {
    constructor(src = "") {
      this._src = "";
      this._loop = false;
      this._volume = 1;
      this._ctx = wxApi.createInnerAudioContext();
      this._ctx.onEnded?.(() => this.onended?.());
      if (src) this.src = src;
    }
    set src(value) {
      this._src = assetResolver ? assetResolver(value) : value;
      this._ctx.src = this._src;
    }
    get src() { return this._src; }
    set loop(value) { this._loop = !!value; this._ctx.loop = this._loop; }
    get loop() { return this._loop; }
    set volume(value) { this._volume = Math.max(0, Math.min(1, Number(value))); this._ctx.volume = this._volume; }
    get volume() { return this._volume; }
    play() { return this._ctx.play(); }
    pause() { return this._ctx.pause(); }
    load() {}
    addEventListener(name, fn) {
      if (name === "ended") this._ctx.onEnded(fn);
      if (name === "error") this._ctx.onError(fn);
    }
  }

  const storage = {
    getItem(key) {
      try {
        const value = wxApi.getStorageSync(String(key));
        return value === undefined || value === null || value === "" ? null : String(value);
      } catch (_) { return null; }
    },
    setItem(key, value) { wxApi.setStorageSync(String(key), String(value)); },
    removeItem(key) { wxApi.removeStorageSync(String(key)); },
    clear() { wxApi.clearStorageSync(); }
  };

  const raf = (fn) => setTimeout(() => fn(Date.now()), 16);
  const caf = (id) => clearTimeout(id);
  const reducedMotion = { matches: false, media: "(prefers-reduced-motion: reduce)" };

  // Install only APIs that the mini-game runtime does not already provide.
  if (!g.Image) g.Image = MiniGameImage;
  if (!g.Audio) g.Audio = MiniGameAudio;
  if (!g.localStorage) g.localStorage = storage;
  if (!g.requestAnimationFrame) g.requestAnimationFrame = raf;
  if (!g.cancelAnimationFrame) g.cancelAnimationFrame = caf;
  if (!g.matchMedia) g.matchMedia = () => reducedMotion;
  if (!g.performance) g.performance = { now: () => Date.now() };

  return {
    Image: g.Image, Audio: g.Audio, localStorage: g.localStorage,
    requestAnimationFrame: g.requestAnimationFrame,
    cancelAnimationFrame: g.cancelAnimationFrame,
    reducedMotion
  };
}
