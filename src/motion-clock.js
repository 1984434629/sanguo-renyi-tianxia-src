/**
 * Lifecycle-aware frame clock for Canvas UI/game rendering.
 * Uses the WeChat platform RAF abstraction and passes a monotonic timestamp.
 */
export function createMotionClock(platform, render, options = {}) {
  const maxDelta = Math.max(0.001, Number(options.maxDeltaSeconds) || 0.05);
  let running = false;
  let hidden = false;
  let handle = null;
  let lastTimestamp = null;
  let elapsed = 0;
  let frame = 0;

  const tick = timestamp => {
    if (!running || hidden) return;
    const now = Number.isFinite(timestamp) ? timestamp : platform.now();
    const delta = lastTimestamp === null ? 0 : Math.max(0, Math.min(maxDelta, (now-lastTimestamp)/1000));
    lastTimestamp = now;
    elapsed += delta;
    frame += 1;
    render({timestamp: now, deltaSeconds: delta, elapsedSeconds: elapsed, frame});
    if (running && !hidden) handle = platform.raf(tick);
  };
  const start = () => {
    if (running || hidden) return;
    running = true;
    lastTimestamp = null;
    handle = platform.raf(tick);
  };
  const stop = () => {
    running = false;
    if (handle !== null) platform.caf?.(handle);
    handle = null;
    lastTimestamp = null;
  };
  platform.lifecycle?.addHide?.(() => { hidden = true; stop(); });
  platform.lifecycle?.addShow?.(() => { hidden = false; start(); });
  return {
    start, stop,
    get running(){ return running; },
    get frame(){ return frame; },
    get elapsedSeconds(){ return elapsed; }
  };
}
