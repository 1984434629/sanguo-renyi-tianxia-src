/**
 * WeChat Mini Game audio adapter.
 * Uses InnerAudioContext; audio files must be local package assets or downloaded
 * to a permitted local path. Original sound IDs are mapped separately.
 */
export function createAudioBridge(wxApi = wx) {
  const contexts = new Map();
  function create(id, src, options = {}) {
    if (!wxApi || typeof wxApi.createInnerAudioContext !== "function") {
      return null;
    }
    const old = contexts.get(id);
    if (old) { try { old.destroy(); } catch (_) {} }
    const audio = wxApi.createInnerAudioContext();
    audio.src = src;
    audio.loop = !!options.loop;
    audio.volume = options.volume == null ? 1 : options.volume;
    contexts.set(id, audio);
    return audio;
  }
  function play(id) {
    const audio = contexts.get(id);
    if (!audio) return false;
    try { audio.seek(0); audio.play(); return true; } catch (_) { return false; }
  }
  function stop(id) {
    const audio = contexts.get(id);
    if (audio) { try { audio.stop(); } catch (_) {} }
  }
  function setMuted(muted) {
    for (const audio of contexts.values()) audio.volume = muted ? 0 : 1;
  }
  function destroy() {
    for (const audio of contexts.values()) { try { audio.destroy(); } catch (_) {} }
    contexts.clear();
  }
  return { create, play, stop, setMuted, destroy, contexts };
}
