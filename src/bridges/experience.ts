import * as T from "three";
import { sound } from "@/audio/sound";
import type { StoryControls } from "@/bridges/workshop";
import { expression } from "@/gl/acting";
import { blend as lerp, step, V } from "@/gl/mill/craft";
import { loadTextures } from "@/gl/textures";
import { createWorld } from "@/gl/world";
import { select } from "@/lib/dom";
import { journey, last, nextIndex, previousIndex, stops, views } from "@/lib/journey";

export async function mountExperience(
  gl: T.WebGLRenderer,
  controls: StoryControls,
  invalidate: () => void,
) {
  const { signal } = controls;
  const $ = (q: string) => select(q);
  const nav = Array.from(document.querySelectorAll<HTMLButtonElement>("nav button"));
  const args = new URLSearchParams(location.search),
    direct = args.has("direct");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const viewer = $("#viewer"),
    surface = $("#show"),
    story = $("#story");
  const distance = () => Math.max(1, story.offsetHeight - viewer.offsetHeight);
  const { ratioAt, progressAt } = journey(direct);
  const toWork = () =>
    $("#work").scrollIntoView({ behavior: reduced.matches ? "instant" : "smooth" });
  // The title can be pressed while the textures are still decoding.
  let pendingStart = false;
  $("#begin").onclick = () => {
    pendingStart = true;
  };
  const loadFallback = () => document.body.classList.add("fallback");
  let paused = reduced.matches,
    ready = false;
  let w: number,
    h: number,
    surfaceHeight: number,
    layoutPending = true,
    ratio: number,
    at = 0,
    goal = 0,
    clock = 1,
    px = 0,
    py = 0,
    mx = 0,
    my = 0,
    oldTime = 0,
    down: [number, number] | null = null,
    index = 0;
  const score = sound(select<HTMLButtonElement>("#sound"), signal);
  const opening = $("#opening");
  const turnLine = $("#turnLine"),
    question = $("#question");
  function caption(node: HTMLElement, f: number) {
    node.style.visibility = f < 0.005 ? "hidden" : "visible";
    node.style.opacity = String(f);
  }
  const loading = $("#loading i");
  const tex = await loadTextures(signal, (value) => {
    loading.style.transform = `scaleX(${value})`;
  });
  if (signal.aborted) return;
  const world = createWorld(gl, tex);
  const { activity, camera, post, water, look } = world;
  let visiting = args.get("view") === "door";
  let focus = Number(visiting);
  const toggleDoor = () => {
    visiting = !visiting;
    score.cue("latch");
    schedule();
  };
  let departure: number | null = null,
    night: number | null = null;
  const morning = $("#begin").textContent,
    morningLabel = $("#begin").getAttribute("aria-label") ?? "Begin";
  const dusk = () => {
    night = clock;
    score.cue("delivery");
    $("#begin").textContent = "Release a lantern";
    $("#begin").setAttribute("aria-label", "Release a lantern");
    document.body.classList.add("nightfall");
    opening.style.visibility = "visible";
    $("#begin").focus({ preventScroll: true });
  };
  function day() {
    night = null;
    $("#begin").textContent = morning;
    $("#begin").setAttribute("aria-label", morningLabel);
    document.body.classList.remove("nightfall");
  }
  function light(x: number, y: number) {
    post.launch(x, y, clock);
    schedule();
    score.cue("apple");
  }
  let arrive: number | null = null,
    greet = -30;
  function measure() {
    layoutPending = false;
    const width = viewer.clientWidth;
    const height = viewer.clientHeight;
    const fullHeight = surface.clientHeight;
    if (!width || !height || !fullHeight) return;
    const turned =
      w !== undefined &&
      (w !== width || surfaceHeight !== fullHeight) &&
      goal > 0 &&
      (goal < last || document.body.classList.contains("performing"));
    w = width;
    h = height;
    surfaceHeight = fullHeight;
    ratio = w / h;
    world.resize(w, h, surfaceHeight);
    if (turned) scrollTo({ top: distance() * ratioAt(goal), behavior: "instant" });
    goal = progressAt(scrollY / distance());
  }
  function resize() {
    // Assigning a canvas dimension clears it. Resize only in the frame that repaints it.
    layoutPending = true;
    schedule();
  }
  function schedule() {
    if (!signal.aborted && !document.hidden) invalidate();
  }
  function render(time: number) {
    if (layoutPending) measure();
    if (!w || !h) return;
    const dt = Math.min(0.1, (time - oldTime) / 1000 || 0.016);
    oldTime = time;
    if (!paused) clock += dt;

    const quick = paused || reduced.matches;
    let flight = 0;
    if (departure !== null) {
      const before = clock - departure;
      flight = quick ? 1 : step(0.36, 2.28, before);
      if (flight === 1) {
        departure = null;
        document.body.classList.remove("leaving");
        flight = 0;
        scrollTo({ top: 0, behavior: "instant" });
        at = goal = 0;
        dusk();
      }
    }
    if (night !== null && at > 0.72) day();
    const evening =
      night === null
        ? 0
        : (quick ? 1 : step(0, 1.84, clock - night)) *
          step(0.61, 0.06, at) *
          step(0.3, 0.01, focus);
    const ease = direct || reduced.matches ? 1 : 1 - Math.exp(-dt * 8.4);
    at = lerp(at, goal, ease);
    if (Math.abs(at - goal) < 0.0002) at = goal;
    px = lerp(px, mx, ease * 0.56);
    py = lerp(py, my, ease * 0.56);
    const target = Number(visiting);
    const stride =
      paused || reduced.matches || direct
        ? 1
        : dt / (visiting ? 1.12 : Math.abs(at - goal) > 0.03 ? 0.32 : 0.86);
    focus += Math.sign(target - focus) * Math.min(stride, Math.abs(target - focus));
    const close = step(0, 1, focus);
    score.follow(at, close, scrollY > distance() + h * 0.55);
    const ink = world.draw({ at, flight, w, h, close, px, py, clock });
    if (at < 1.79) {
      arrive = null;
      greet = -30;
    } else if (at >= 1.89 && arrive === null) arrive = clock;
    const cel = expression(clock, arrive, greet, paused);
    post.returnHome(camera, clock, flight, evening, quick);
    post.show(camera, ink, at, clock, look, px, py, cel, w, h, reduced.matches, paused);
    document.body.style.setProperty("--at", String(at));
    document.body.classList.toggle("drawing", at >= 1.61 && at < 4.78);
    caption(
      opening,
      (night === null || quick ? 1 : step(1.4, 2.19, clock - night)) *
        (1 - step(0.16, 0.42, at)) *
        (1 - step(0, 0.28, close)),
    );
    caption(
      turnLine,
      step(0.32, 0.73, at) * (1 - step(1.13, 1.36, at)) * (1 - step(0, 0.29, close)),
    );
    caption(question, step(1.73, 1.935, at) * (1 - step(2.09, 2.25, at)));
    question.style.setProperty("--line", String(1 - step(1.88, 2, at)));
    const next = nextIndex(at);
    const message = visiting
      ? "Back to the valley"
      : next < 0
        ? "Explore my work"
        : [
            "",
            "Scroll to explore",
            "See the drawing",
            "Follow the road",
            at < 3.42 ? "Follow her" : "See both routes",
            "See my sketchbook",
            "Enter the workshop",
          ][next];
    if ($("#step span").textContent !== message) {
      $("#step").setAttribute("aria-label", message);
      $("#step span").textContent = message;
    }
    index = stops.reduce(
      (best, v, i) => (Math.abs(v - at) < Math.abs(stops[best] - at) ? i : best),
      0,
    );
    document.body.classList.toggle("visiting", visiting);

    document.body.classList.toggle("writing", at >= 1.73 && at <= 2.34);
    nav.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(i === index));
    });
    if (!ready) {
      document.body.dataset.ready = "true";
      ready = true;
    }
    if (
      focus !== target ||
      (!paused && scrollY < distance() + h) ||
      at !== goal ||
      Math.abs(px - mx) + Math.abs(py - my) > 0.001
    )
      schedule();
  }
  function scroll() {
    goal = progressAt(scrollY / distance());
    schedule();
  }
  // Give the hand and the page time to complete a gesture on chapter
  // clicks. Native scroll, touch, anchors and keyboard always take over.
  let travel = 0;
  const cancel = () => {
    cancelAnimationFrame(travel);
    travel = 0;
  };
  for (const name of ["wheel", "touchstart", "pointerdown", "keydown", "resize", "hashchange"])
    window.addEventListener(name, cancel, { signal, passive: true, capture: true });
  function travelTo(target: number) {
    const from = scrollY;
    const delta = distance() * ratioAt(target) - from;
    const duration = Math.min(3900, Math.max(525, Math.abs(target - goal) * 2640));
    const start = performance.now();
    function move(now: number) {
      const t = Math.min(1, (now - start) / duration);
      scrollTo({ top: from + delta * (t * 0.36 + 0.64 * step(0, 1, t)), behavior: "instant" });
      travel = t >= 1 ? 0 : requestAnimationFrame(move);
    }
    travel = requestAnimationFrame(move);
  }
  const jump = (i: number, mid = false) => {
    cancel();
    if (i === 0 && night !== null) day();
    if (i < 0 || i >= stops.length) return;
    if (i === 3 && goal <= 2.99 && !paused && !direct && !reduced.matches) post.trace();
    visiting = false;
    schedule();
    if (
      i >= 4 &&
      goal >= 4.05 &&
      !direct &&
      !reduced.matches &&
      !paused &&
      scrollY <= distance() + 2
    ) {
      travelTo(stops[i]);
      return;
    }
    scrollTo({
      top: distance() * ratioAt(mid ? 3.54 : stops[i]),
      behavior: reduced.matches || direct ? "instant" : "smooth",
    });
  };
  function motion() {
    paused = !paused;
    $("#pause").setAttribute("aria-label", paused ? "Play motion" : "Pause motion");
    $("#pause").dataset.paused = String(paused);
    schedule();
  }
  $("#pause").onclick = motion;
  $("#pause").dataset.paused = String(paused);
  if (paused) $("#pause").setAttribute("aria-label", "Play motion");
  const clean = () => {
    document.body.classList.toggle("clean");
  };
  $("#clean").onclick = clean;
  nav.forEach((b, i) => {
    b.onclick = () => jump(i);
  });
  $("#begin").onclick = () => {
    if (night === null) jump(1);
    else light((Math.random() - 0.5) * 0.79, -0.38);
  };
  function abortFlight() {
    if (departure === null) return;
    departure = null;
    document.body.classList.remove("leaving");
    schedule();
  }
  window.addEventListener(
    "mill-home",
    () => {
      cancel();
      document.body.classList.add("leaving");
      departure = clock;
      schedule();
    },
    { signal },
  );
  for (const action of ["wheel", "touchstart", "pointerdown", "keydown", "hashchange", "resize"])
    window.addEventListener(action, abortFlight, { signal, passive: true, capture: true });
  $("#step").onclick = () => {
    const next = nextIndex(goal);
    if (visiting) jump(0);
    else if (next < 0) toWork();
    else jump(next, next === 4 && goal < 3.39);
  };
  post.attach(schedule, score.cue, controls);
  $(".try").onclick = () => jump(4);
  window.addEventListener("hashchange", () => document.body.classList.remove("clean"), { signal });
  window.addEventListener(
    "scroll",
    () => {
      visiting = false;
      scroll();
    },
    { signal, passive: true },
  );
  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      const nx = (2 * e.clientX) / w - 1,
        ny = 1 - (2 * e.clientY) / h;
      gl.domElement.style.cursor =
        at < 1.25 && activity.hit(nx, ny, camera)
          ? "pointer"
          : visiting
            ? "zoom-out"
            : at < 1.25 && doorway(nx, ny)
              ? "zoom-in"
              : "";
      if (paused || reduced.matches || (at > 2.42 && at < 6.25)) return;
      mx = (2 * e.clientX) / w - 1;
      my = (2 * e.clientY) / h - 1;
      schedule();
    },
    { signal },
  );
  function doorway(x: number, y: number) {
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(x, y), camera);
    const point = V();
    return (
      ray.ray.intersectPlane(new T.Plane(V(0, 0, 1), -0.13), point) &&
      point.x > 2.34 &&
      point.x < 6.31 &&
      point.y > 1.06 &&
      point.y < 4.02
    );
  }
  gl.domElement.addEventListener(
    "pointerdown",
    (e) => {
      down = [e.clientX, e.clientY];
    },
    { signal },
  );
  gl.domElement.addEventListener(
    "pointerup",
    (e) => {
      if (!down || Math.hypot(down[0] - e.clientX, down[1] - e.clientY) > 9) return;
      if (document.body.classList.contains("clean")) {
        clean();
        return;
      }
      if (
        at > 1.77 &&
        at < 2.21 &&
        e.clientX / w > (ratio > 0.98 ? 0.64 : 0.21) &&
        e.clientY / h > (ratio > 0.98 ? 0.19 : 0.57)
      ) {
        const gaze = expression(clock, arrive, greet, paused);
        greet = clock - (paused ? 0 : 0.22 * gaze);
        arrive = greet;
        schedule();
        down = null;
        return;
      }
      const x = (2 * e.clientX) / w - 1,
        y = 1 - (2 * e.clientY) / h;
      down = null;
      if (at > 1.25) return;
      if (night !== null && at < 0.24 && !visiting && !doorway(x, y)) {
        light(x, y);
        return;
      }
      if (at < 1.25 && activity.greet(x, y, camera, clock)) {
        schedule();
        return;
      }
      if (visiting || (at < 1.25 && doorway(x, y))) {
        toggleDoor();
        return;
      }
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2(x, y), camera);
      const point = V();
      if (ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), 0), point)) {
        water.touch(point.x, point.z, clock);
        if (point.z > 3.2 && y < -0.26) score.cue("ripple");
      }
      down = null;
    },
    { signal },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || scrollY > distance() + 8)
        return;
      if (e.key === "Escape") {
        document.body.classList.remove("clean");
        if (visiting) toggleDoor();
      }
      if (
        e.key.toLowerCase() === "d" &&
        at < 1.25 &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.repeat
      )
        toggleDoor();
      if (e.key === "ArrowRight") {
        const next = nextIndex(goal);
        if (next >= 0) jump(next, next === 4 && goal < 3.39);
        else toWork();
      }
      if (e.key === "ArrowLeft") jump(previousIndex(goal));
      if (e.key === "h") clean();
      if (e.code === "Space" && document.activeElement?.tagName !== "BUTTON") {
        e.preventDefault();
        motion();
      }
    },
    { signal },
  );
  document.addEventListener("visibilitychange", schedule, { signal });
  reduced.addEventListener(
    "change",
    () => {
      if (reduced.matches && !paused) motion();
      schedule();
    },
    { signal },
  );
  gl.domElement.addEventListener("webglcontextlost", loadFallback, { signal });
  gl.domElement.addEventListener(
    "webglcontextrestored",
    () => {
      document.body.classList.remove("fallback");
      resize();
    },
    { signal },
  );
  const observer = new ResizeObserver(resize);
  observer.observe(viewer);
  observer.observe(surface);
  signal.addEventListener(
    "abort",
    () => {
      cancel();
      observer.disconnect();
      world.dispose();
    },
    { once: true },
  );
  // CSS follows the visible viewport even when the drawing buffer stays the same.
  gl.domElement.style.removeProperty("width");
  gl.domElement.style.removeProperty("height");
  const start = visiting
    ? 0
    : views.indexOf(args.get("view") === "market" ? "path" : (args.get("view") ?? ""));
  if (
    start !== -1 &&
    scrollY === 0 &&
    !location.hash &&
    (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)?.type !==
      "reload"
  ) {
    scrollTo(0, distance() * ratioAt(stops[start]));
  }
  at = goal = progressAt(scrollY / distance());
  if (pendingStart && !location.hash && scrollY === 0) jump(1);
  if (start === 3 && !paused && !direct && !reduced.matches) post.trace();
  return render;
}
