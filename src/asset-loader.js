/**
 * Original-game asset loader for WeChat Mini Game.
 *
 * Logical asset keys stay identical to the original `ASSETS` object. SVG and
 * WebP sources use pre-rasterized PNG copies; JPEG and WAV files are copied
 * byte-for-byte into the assets_png game-assets subpackage. Original source
 * files remain in the ignored assets/ backup folder and are never overwritten.
 */
import { ASSET_MANIFEST } from "./asset-manifest.js";

export function resolveAssetPath(logicalPath, manifest = ASSET_MANIFEST) {
  const key = String(logicalPath ?? "");
  const entry = manifest[key];
  if (entry?.runtimePath) return entry.runtimePath;
  return key;
}

export function createAssetLoader(platform, options = {}) {
  if (!platform?.createImage) throw new TypeError("platform.createImage is required");
  const manifest = options.manifest || ASSET_MANIFEST;
  const pending = new Map();
  const loaded = new Map();
  const pathToLogical = new Map();

  for (const [logical, entry] of Object.entries(manifest)) {
    if (entry.runtimePath) pathToLogical.set(entry.runtimePath, logical);
  }

  function resolvePath(logicalPath) {
    return resolveAssetPath(logicalPath, manifest);
  }

  function resolveOriginalAsset(logicalPath, originalValue) {
    const entry = manifest[String(logicalPath ?? "")];
    return entry?.runtimePath || originalValue || String(logicalPath ?? "");
  }

  function loadDirectImage(source) {
    const src = String(source ?? "");
    if (!src) return Promise.reject(new Error("Empty image source"));
    if (loaded.has(src)) return Promise.resolve(loaded.get(src));
    if (pending.has(src)) return pending.get(src);

    const task = new Promise((resolve, reject) => {
      let image;
      try {
        image = platform.createImage();
      } catch (error) {
        reject(error);
        return;
      }
      image.onload = () => {
        loaded.set(src, image);
        pending.delete(src);
        resolve(image);
      };
      image.onerror = error => {
        pending.delete(src);
        const failure = new Error(`Image load failed: ${src}`);
        failure.cause = error;
        reject(failure);
      };
      try {
        image.src = src;
      } catch (error) {
        pending.delete(src);
        reject(error);
      }
    });
    pending.set(src, task);
    return task;
  }

  function loadImage(logicalOrPath) {
    return loadDirectImage(resolvePath(logicalOrPath));
  }

  function getImage(logicalOrPath) {
    const src = resolvePath(logicalOrPath);
    return loaded.get(src) || null;
  }

  function resolveImage(source) {
    const src = String(source ?? "");
    if (!src) return null;
    const resolved = resolvePath(src);
    return loaded.get(resolved) || loaded.get(src) || null;
  }

  async function preloadImages(paths, config = {}) {
    const unique = [...new Set((paths || []).map(String).filter(Boolean))];
    const concurrency = Math.max(1, Math.min(12, Number(config.concurrency) || 6));
    const onProgress = typeof config.onProgress === "function" ? config.onProgress : () => {};
    const failFast = config.failFast !== false;
    const images = Object.create(null);
    const errors = [];
    let cursor = 0;
    let completed = 0;

    async function worker() {
      while (cursor < unique.length) {
        const index = cursor++;
        const key = unique[index];
        try {
          images[key] = await loadImage(key);
        } catch (error) {
          errors.push({ key, error });
          if (failFast) throw error;
        } finally {
          completed++;
          onProgress({
            loaded: completed,
            total: unique.length,
            key,
            percent: unique.length ? Math.round(completed / unique.length * 100) : 100,
            error: errors.length ? errors[errors.length - 1] : null
          });
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(concurrency, unique.length || 1) }, worker));
    if (failFast && errors.length) throw errors[0].error;
    return { images, errors, loaded: completed, total: unique.length };
  }

  function imageKeys() {
    return Object.keys(manifest).filter(key => manifest[key]?.mime?.startsWith("image/"));
  }

  function audioKeys() {
    return Object.keys(manifest).filter(key => manifest[key]?.mime?.startsWith("audio/"));
  }

  return {
    manifest,
    resolvePath,
    resolveOriginalAsset,
    loadImage,
    loadDirectImage,
    getImage,
    resolveImage,
    preloadImages,
    imageKeys,
    audioKeys,
    get loadedCount() { return loaded.size; },
    get pendingCount() { return pending.size; },
    clear() { loaded.clear(); pending.clear(); }
  };
}
