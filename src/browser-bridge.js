/**
 * Browser-global compatibility bridge for the original V12.8 module.
 * This is a migration shim, not a full browser implementation.
 */
export function createBrowserBridge(runtime, platform, options = {}) {
  if (!runtime?.document || !runtime?.MiniNode) throw new TypeError("Canvas DOM runtime required");
  const document = runtime.document;
  const eventTarget = new runtime.MiniNode("#window", 9);
  const width = Number(platform?.width) || 375;
  const height = Number(platform?.height) || 667;
  const pixelRatio = Number(platform?.pixelRatio) || 1;
  const assetResolver = typeof options.assetResolver === "function"
    ? options.assetResolver
    : (logicalPath, originalValue) => originalValue || String(logicalPath ?? "");

  const location = {
    protocol: "file:",
    hostname: "",
    host: "",
    origin: "file://local",
    pathname: "/index.html",
    search: "",
    hash: "",
    href: "file:///index.html",
    assign() {},
    replace() {},
    reload() {}
  };
  const navigator = {
    userAgent: "TapTapMiniGame CanvasDOM",
    platform: "TapTapMiniGame",
    language: "zh-CN",
    onLine: true,
    maxTouchPoints: 1
  };
  const history = {
    length: 1,
    state: null,
    pushState(state) { this.state = state; },
    replaceState(state) { this.state = state; },
    back() {},
    forward() {},
    go() {}
  };
  const matchMedia = query => {
    const q = String(query || "");
    let matches = false;
    const min = q.match(/min-width\s*:\s*([\d.]+)px/i);
    const max = q.match(/max-width\s*:\s*([\d.]+)px/i);
    if (min) matches = width >= Number(min[1]);
    if (max) matches = matches && width <= Number(max[1]);
    if (/prefers-reduced-motion\s*:\s*reduce/i.test(q)) matches = false;
    const listeners = new Set();
    return {
      media: q, matches, onchange: null,
      addEventListener(type, fn) { if (type === "change") listeners.add(fn); },
      removeEventListener(type, fn) { if (type === "change") listeners.delete(fn); },
      addListener(fn) { listeners.add(fn); },
      removeListener(fn) { listeners.delete(fn); },
      dispatchEvent(event) { for (const fn of listeners) fn.call(this, event); return true; }
    };
  };
  const performance = { now: () => platform?.now?.() ?? Date.now() };
  const requestAnimationFrame = fn => {
    const frame = timestamp => {
      fn(timestamp);
      runtime.render(timestamp);
    };
    return platform?.raf?.(frame) ?? setTimeout(() => frame(performance.now()), 16);
  };
  const cancelAnimationFrame = id => platform?.caf?.(id) ?? clearTimeout(id);
  const Image = class {
    constructor() {
      if (!platform?.createImage) throw new Error("Canvas image creation unavailable");
      return platform.createImage();
    }
  };

  const hostApi = platform?.tap || platform?.wx ||
    (typeof tap !== "undefined" ? tap : (typeof wx !== "undefined" ? wx : null));
  class Audio {
    constructor(source = "") {
      this._src = "";
      this._volume = 1;
      this._loop = false;
      this._listeners = new Map();
      this._context = platform?.createInnerAudioContext?.() ||
        hostApi?.createInnerAudioContext?.() || null;
      this._webContext = null;
      this._bufferPromise = null;
      this._buffer = null;
      this._sourceNode = null;
      this._gainNode = null;
      this._startedAt = 0;
      this._offset = 0;
      this._eventUnsubscribers = [];
      const bind = (name, method) => {
        const callback = event => this._dispatch(name, event);
        if (typeof this._context?.[method] === "function") {
          this._context[method](callback);
          this._eventUnsubscribers.push(() => this._context?.off?.(name, callback));
        }
      };
      bind("ended", "onEnded");
      bind("error", "onError");
      bind("canplay", "onCanplay");
      bind("play", "onPlay");
      bind("pause", "onPause");
      bind("timeupdate", "onTimeUpdate");
      if (source) this.src = source;
    }
    _getWebContext() {
      if (this._context) return null;
      if (!this._webContext) {
        try {
          this._webContext = platform?.getAudioContext?.() ||
            (typeof platform?.createAudioContext === "function" ? platform.createAudioContext() : null);
        } catch (_) {}
      }
      return this._webContext;
    }
    _dispatch(type, event) {
      const property = this[`on${type}`];
      if (typeof property === "function") property.call(this, event);
      for (const listener of [...(this._listeners.get(type) || [])]) listener.call(this, event);
      // TapTap InnerAudioContext instances are not auto-released.
      // One-shot cloned sound effects can be destroyed as soon as they end.
      if (type === "ended" && !this._loop && this._context) {
        try { this._context.destroy?.(); } catch (_) {}
        this._context = null;
      }
    }
    set src(value) {
      const raw = String(value ?? "");
      this._src = typeof assetResolver === "function" ? assetResolver(raw, raw) : raw;
      if (this._context) {
        this._context.src = this._src;
      } else if (this._src && typeof platform?.loadAudioBuffer === "function") {
        this._bufferPromise = platform.loadAudioBuffer(this._src).then(buffer => {
          this._buffer = buffer;
          this._dispatch("canplay");
          return buffer;
        }).catch(error => {
          this._dispatch("error", error);
          return null;
        });
      }
    }
    get src() { return this._src; }
    set loop(value) {
      this._loop = !!value;
      if (this._context) this._context.loop = this._loop;
      if (this._sourceNode) this._sourceNode.loop = this._loop;
    }
    get loop() { return this._loop; }
    set volume(value) {
      const n = Number(value);
      this._volume = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;
      if (this._context) this._context.volume = this._volume;
      if (this._gainNode) this._gainNode.gain.value = this._volume;
    }
    get volume() { return this._volume; }
    get currentTime() {
      if (this._context) return Number(this._context.currentTime) || 0;
      const context = this._getWebContext();
      return this._sourceNode && context ? Math.max(0, context.currentTime - this._startedAt + this._offset) : this._offset;
    }
    set currentTime(value) {
      const next = Math.max(0, Number(value) || 0);
      if (this._context) this._context.seek?.(next);
      else this._offset = next;
    }
    get duration() {
      if (this._context) return Number(this._context.duration) || 0;
      return Number(this._buffer?.duration) || 0;
    }
    async play() {
      if (this._context) return this._context.play();
      const context = this._getWebContext();
      if (!context || !this._bufferPromise) return false;
      const buffer = this._buffer || await this._bufferPromise;
      if (!buffer) return false;
      if (context.state === "suspended") {
        try { await context.resume(); } catch (_) {}
      }
      this.pause();
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      source.loop = this._loop;
      gain.gain.value = this._volume;
      source.connect(gain);
      gain.connect(context.destination);
      source.onended = () => {
        if (this._sourceNode === source) {
          this._sourceNode = null;
          this._gainNode = null;
          this._offset = 0;
          this._dispatch("ended");
        }
      };
      this._sourceNode = source;
      this._gainNode = gain;
      this._startedAt = context.currentTime;
      const offset = Math.min(this._offset, Math.max(0, buffer.duration - 0.001));
      source.start(0, offset);
      this._dispatch("play");
      return true;
    }
    pause() {
      if (this._context) { this._context.pause?.(); return; }
      if (this._sourceNode) {
        try { this._sourceNode.stop(); } catch (_) {}
        this._sourceNode = null;
        this._gainNode = null;
        this._dispatch("pause");
      }
    }
    load() {}
    cloneNode() {
      const clone = new Audio(this._src);
      clone.loop = this.loop;
      clone.volume = this.volume;
      return clone;
    }
    addEventListener(type, listener) {
      if (typeof listener !== "function") return;
      const list = this._listeners.get(type) || [];
      if (!list.includes(listener)) list.push(listener);
      this._listeners.set(type, list);
    }
    removeEventListener(type, listener) {
      const list = this._listeners.get(type) || [];
      this._listeners.set(type, list.filter(item => item !== listener));
    }
    removeAttribute(name) { if (name === "src") { this._src = ""; if (this._context) this._context.src = ""; } }
    canPlayType() { return "probably"; }
  }
  const AudioContext = typeof platform?.createAudioContext === "function"
    ? class { constructor() { return platform.createAudioContext(); } }
    : (typeof globalThis.AudioContext === "function"
      ? globalThis.AudioContext
      : (typeof hostApi?.createWebAudioContext === "function"
        ? class { constructor() { return hostApi.createWebAudioContext(); } }
        : undefined));

  const globals = {
    document, window: null, self: null, location, navigator, history,
    localStorage: platform?.localStorage || platform?.storage,
    matchMedia, performance, requestAnimationFrame, cancelAnimationFrame,
    MutationObserver: runtime.MiniMutationObserver,
    Image, Audio,
    innerWidth: width, innerHeight: height, devicePixelRatio: pixelRatio,
    pageXOffset: 0, pageYOffset: 0,
    addEventListener: (type, fn, options) => eventTarget.addEventListener(type, fn, options),
    removeEventListener: (type, fn, options) => eventTarget.removeEventListener(type, fn, options),
    dispatchEvent: event => eventTarget.dispatchEvent(event),
    confirm: () => false,
    alert: () => {},
    __v128ResolveAsset: assetResolver
  };
  if (AudioContext) {
    globals.AudioContext = AudioContext;
    globals.webkitAudioContext = AudioContext;
  }
  const window = {
    ...globals,
    window: null, self: null, document,
    addEventListener: globals.addEventListener,
    removeEventListener: globals.removeEventListener,
    dispatchEvent: globals.dispatchEvent,
    getComputedStyle: node => runtime.getComputedStyle(node),
    scrollTo() {},
    scrollBy() {},
    focus() {},
    blur() { eventTarget.dispatchEvent({ type: "blur" }); }
  };
  window.window = window;
  window.self = window;
  globals.window = window;
  globals.self = window;
  document.defaultView = window;

  const onHide = () => {
    document.hidden = true;
    document.visibilityState = "hidden";
    document.dispatchEvent({ type: "visibilitychange" });
    eventTarget.dispatchEvent({ type: "blur" });
  };
  const onShow = () => {
    document.hidden = false;
    document.visibilityState = "visible";
    document.dispatchEvent({ type: "visibilitychange" });
  };
  platform?.lifecycle?.addHide?.(onHide);
  platform?.lifecycle?.addShow?.(onShow);

  return {
    globals, window, document, location, navigator, matchMedia,
    install(target = globalThis) {
      const previous = new Map();
      for (const [key, value] of Object.entries(globals)) {
        previous.set(key, Object.getOwnPropertyDescriptor(target, key));
        Object.defineProperty(target, key, { configurable: true, writable: true, enumerable: true, value });
      }
      return () => {
        for (const key of Object.keys(globals)) {
          const descriptor = previous.get(key);
          if (descriptor) Object.defineProperty(target, key, descriptor);
          else if (target[key] === globals[key]) delete target[key];
        }
      };
    },
    onHide, onShow
  };
}
