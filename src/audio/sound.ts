import { createScore, eighth } from "@/audio/score";

// Only the button can initialise Web Audio. The note clock stays independent
// of the renderer, motion pause, pointer events and chapter changes.
export function sound(button: HTMLButtonElement, signal: AbortSignal) {
  let ctx: AudioContext | undefined,
    score: ReturnType<typeof createScore> | undefined,
    timer: ReturnType<typeof setInterval> | undefined,
    stopper: ReturnType<typeof setTimeout> | undefined;
  let enabled = false,
    at = 0,
    door = 0,
    away = false,
    index = 0,
    next = 0,
    revision = 0;
  let pencil = -1;
  const audible = () => enabled && !document.hidden && !away;
  const label = () => {
    button.setAttribute("aria-pressed", String(enabled));
    button.title = enabled ? "Mute sound" : "Turn on sound";
  };
  function tick() {
    if (!ctx || !score) return;
    const t = ctx.currentTime;
    if (next < t) next = t + 0.018;
    while (next < t + 0.17) {
      score.play(index++, next);
      next += eighth;
    }
  }
  async function sync() {
    const id = ++revision;
    clearTimeout(stopper);
    clearInterval(timer);
    if (!audible()) {
      if (!ctx || !score) return;
      score.volume(ctx.currentTime, 0);
      stopper = setTimeout(() => {
        if (!audible()) ctx?.suspend().catch(() => {});
      }, 215);
      return;
    }
    try {
      if (!ctx || !score) {
        ctx = new AudioContext();
        score = createScore(ctx);
      }
      await ctx.resume();
      if (id !== revision) return;
      score.scene(ctx.currentTime, at, door);
      score.volume(ctx.currentTime, 1);
      tick();
      timer = setInterval(tick, 55);
    } catch {
      enabled = false;
      label();
      button.title = "Sound unavailable. Click to retry.";
      button.setAttribute("aria-label", button.title);
      ctx?.close().catch(() => {});
      ctx = undefined;
      score = undefined;
      next = 0;
    }
  }
  button.onclick = () => {
    enabled = !enabled;
    button.setAttribute("aria-label", "Sound");
    label();
    sync();
  };
  document.addEventListener("visibilitychange", sync, { signal });
  window.addEventListener(
    "pagehide",
    () => {
      if (ctx) ctx.suspend().catch(() => {});
    },
    { signal },
  );
  window.addEventListener("pageshow", sync, { signal });
  signal.addEventListener(
    "abort",
    () => {
      revision++;
      clearInterval(timer);
      clearTimeout(stopper);
      button.onclick = null;
      void ctx?.close();
    },
    { once: true },
  );
  return {
    follow(position: number, close: number, beyond: boolean) {
      at = position;
      door = close;
      if (away !== beyond) {
        away = beyond;
        sync();
      } else if (ctx && score && audible()) score.scene(ctx.currentTime, at, door);
    },
    cue(kind: string) {
      if (!ctx || !score || !audible() || ctx.state !== "running") return;
      const t = ctx.currentTime + 0.012;
      if (kind === "pencil") {
        if (t - pencil < 0.32) return;
        pencil = t;
      }
      score.cue(kind, t);
    },
  };
}
