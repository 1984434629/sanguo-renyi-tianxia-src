/**
 * localStorage-compatible synchronous adapter backed by WeChat Mini Game storage.
 * Values follow Web Storage string coercion. This adapter preserves the original
 * save keys and does not migrate, rename, or rewrite game data.
 */
export function createLocalStorage(wxApi = (typeof wx !== "undefined" ? wx : null)) {
  const memory = new Map();
  const read = key => {
    try {
      const value = wxApi?.getStorageSync?.(String(key));
      return value === undefined || value === null ? null : String(value);
    } catch (_) {
      return memory.has(String(key)) ? memory.get(String(key)) : null;
    }
  };
  const write = (key, value) => {
    key = String(key); value = String(value);
    memory.set(key, value);
    try { wxApi?.setStorageSync?.(key, value); } catch (error) {
      // Keep a process-local fallback; caller can continue but data is not durable.
      console.warn("[V12.8 migration] localStorage write fallback", error);
    }
  };
  return {
    get length() {
      try { return Number(wxApi?.getStorageInfoSync?.().keys?.length ?? memory.size); }
      catch (_) { return memory.size; }
    },
    key(index) {
      try { return wxApi?.getStorageInfoSync?.().keys?.[Number(index)] ?? null; }
      catch (_) { return [...memory.keys()][Number(index)] ?? null; }
    },
    getItem(key) { return read(key); },
    setItem(key, value) { write(key, value); },
    removeItem(key) {
      key = String(key); memory.delete(key);
      try { wxApi?.removeStorageSync?.(key); } catch (_) {}
    },
    clear() {
      memory.clear();
      try { wxApi?.clearStorageSync?.(); } catch (_) {}
    }
  };
}
