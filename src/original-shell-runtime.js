/**
 * Builds the original V12.8 static UI shell on the Canvas-backed DOM runtime.
 * The game bootstrap installs this runtime before invoking the original
 * gameplay module; this module owns DOM rendering, images and touch mapping.
 */
import { createCanvasDOM } from "./canvas-dom.js";
import { createBrowserBridge } from "./browser-bridge.js";
import { createAssetLoader } from "./asset-loader.js";
import { ORIGINAL_STATIC_HTML } from "../original/static-shell.js";

export function createOriginalShellRuntime({
  canvas,
  platform,
  htmlText = ORIGINAL_STATIC_HTML,
  resolveImage = () => null,
  onInvalidate = () => {},
  onAssetProgress = () => {},
  onAssetError = () => {}
}) {
  if (!canvas?.getContext) throw new TypeError("Main Canvas is required");
  if (!platform) throw new TypeError("WeChat platform adapter is required");

  const assets = createAssetLoader(platform);
  const requestedDomImages = new Set();
  let runtime;
  const resolveDomImage = source => {
    const cached = assets.resolveImage(source);
    if (cached) return cached;
    if (source && !requestedDomImages.has(String(source))) {
      const key = String(source);
      requestedDomImages.add(key);
      assets.loadImage(key).then(() => {
        requestedDomImages.delete(key);
        runtime?.render();
        onInvalidate();
      }).catch(error => {
        requestedDomImages.delete(key);
        onAssetError(error, key);
      });
    }
    return resolveImage(source) || null;
  };
  runtime = createCanvasDOM({
    ctx: canvas.getContext("2d"),
    width: platform.width,
    height: platform.height,
    htmlText,
    resolveImage: resolveDomImage,
    createCanvas: () => platform.createCanvas?.() || null,
    onInvalidate
  });
  const bridge = createBrowserBridge(runtime, platform, {
    assetResolver: assets.resolveOriginalAsset
  });

  const staticImageSources = runtime.document.querySelectorAll("img")
    .map(node => node.getAttribute("src"))
    .filter(Boolean);

  const ready = assets.preloadImages(staticImageSources, {
    concurrency: 4,
    onProgress: onAssetProgress
  }).then(result => {
    runtime.render();
    onInvalidate();
    return result;
  });

  const pointFromTouch = event => {
    const point = event?.changedTouches?.[0] || event?.touches?.[0] || event || {};
    return {
      x: Number(point.clientX ?? point.pageX ?? point.x ?? 0),
      y: Number(point.clientY ?? point.pageY ?? point.y ?? 0),
      id: Number(point.identifier ?? point.pointerId ?? 1) || 1
    };
  };
  platform.onTouchStart?.(event => {
    const p = pointFromTouch(event);
    runtime.dispatchTouch("pointerdown", p.x, p.y, p.id);
  });
  platform.onTouchMove?.(event => {
    const p = pointFromTouch(event);
    runtime.dispatchTouch("pointermove", p.x, p.y, p.id);
  });
  platform.onTouchEnd?.(event => {
    const p = pointFromTouch(event);
    runtime.dispatchTouch("pointerup", p.x, p.y, p.id);
  });
  platform.onTouchCancel?.(event => {
    const p = pointFromTouch(event);
    runtime.dispatchTouch("pointercancel", p.x, p.y, p.id);
  });

  return {
    ...runtime,
    bridge,
    assets,
    ready,
    installGlobals(target = globalThis) { return bridge.install(target); },
    dispose() { bridge.onHide(); assets.clear(); }
  };
}
