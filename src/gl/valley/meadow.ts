import * as T from "three";
import { blend, step } from "@/gl/mill/craft";
import type { Cue, Plan, Textures } from "@/gl/types";
import { village } from "@/gl/valley/villagers";
import { element } from "@/lib/dom";
import type { Point } from "@/lib/itinerary";
import { end, plan, start, trailMask, tree } from "@/lib/itinerary";

type View = { left: number; top: number; scale: number; close: number; w: number; h: number };

const el = (id: string) => element(id);
const button = (id: string) => el(id) as HTMLButtonElement;
const paint = (node: HTMLElement, f: number) => {
  node.style.opacity = String(f);
  node.style.visibility = f < 0.005 ? "hidden" : "visible";
};
const place = (node: Element, p: Point, scale: number) =>
  node.setAttribute("transform", `translate(${p.x} ${p.y}) scale(${scale})`);
const ink = (path: Element, length: number, t: number, width: number) => {
  path.setAttribute("stroke-dasharray", `${length * t} ${length + 2}`);
  path.setAttribute("stroke-width", String(width));
};
function editor(redraw: () => void, model: Plan, cue: Cue, signal: AbortSignal) {
  const svg = el("routes"),
    grip = button("grip"),
    tools = el("tools"),
    result = el("result"),
    comparison = el("comparison"),
    undo = button("undo"),
    redo = button("redo"),
    reset = button("reset"),
    replay = button("replay"),
    pen = button("pen"),
    pad = el("sketchpad"),
    orchard = button("orchard"),
    status = el("notice");
  const cart = model.cart;

  const long = el("long"),
    casting = el("casting"),
    pacing = el("pacing"),
    trail = el("trail"),
    under = el("under"),
    tread = el("tread");
  for (const path of [casting, long, pacing]) path.setAttribute("d", cart.path);
  let board: View,
    drag: {
      x: number;
      y: number;
      pt: Point;
      threshold: number;
      id: number;
      stroke: Point[] | null;
    } | null,
    preview: ReturnType<Plan["preview"]> | null,
    lastMark: Point,
    sketch = false,
    drawAt: number | null = null,
    traceRequested = false;
  let started: number | null = null,
    now = 0,
    freeze = false,
    previous = "",
    lastMessage = "",
    lastPath = "",
    arrived = false,
    picked = false;
  const clear = () => {
    sketch = false;
    drag = null;
    preview = null;
    pen.setAttribute("aria-pressed", "false");
    element("penLabel").textContent = "Draw a path";
    redraw();
  };
  function send() {
    cue("pencil");
    clear();
    started = now;
    picked = false;
    arrived = false;
    status.textContent = "Route ready";
    previous = "";
  }
  function update() {
    undo.disabled = !model.get().canUndo;
    redo.disabled = !model.get().canRedo;
    reset.disabled = model.original();
    orchard.textContent = model.via() ? "Skip orchard" : "Add orchard";
    orchard.setAttribute("aria-pressed", String(model.via()));
    send();
  }
  for (const [control, fn] of [
    [undo, model.undo],
    [redo, model.redo],
    [reset, model.reset],
    [orchard, model.orchard],
  ] as const) {
    control.onclick = () => {
      fn();
      update();
    };
  }
  replay.onclick = () => {
    if (freeze) button("pause").click();
    send();
  };
  pen.onclick = () => {
    if (sketch) {
      clear();
      return;
    }
    sketch = true;
    started = null;
    arrived = false;
    pen.setAttribute("aria-pressed", "true");
    element("penLabel").textContent = "Cancel drawing";
    status.textContent = "Draw across the grass. The mill and market connect automatically.";
    redraw();
  };
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && (sketch || drag)) {
        clear();
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "z" &&
        !tools.inert &&
        scrollY <= element("story").offsetHeight - board.h + 5
      ) {
        e.preventDefault();
        (e.shiftKey ? redo : undo).click();
      }
    },
    { signal },
  );
  function world(e: PointerEvent) {
    const r = svg.getBoundingClientRect();
    return {
      x: board.left + (e.clientX - r.left) / board.scale,
      y: board.top + (e.clientY - r.top) / board.scale,
    };
  }
  for (const target of [pad, grip]) {
    target.onpointerdown = (e: PointerEvent) => {
      if (drag || e.button !== 0 || !board) return;
      target.setPointerCapture(e.pointerId);
      const p = world(e);
      drag = {
        x: e.clientX,
        y: e.clientY,
        pt: model.grip(),
        threshold: e.pointerType === "mouse" ? 6 : 10,
        id: e.pointerId,
        stroke: target === pad ? [p] : null,
      };
      if (drag.stroke) {
        cue("pencil");
        lastMark = p;
        preview = model.preview(null, drag.stroke);
        started = null;
        arrived = false;
      }
      redraw();
    };
    target.onpointermove = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      if (drag.stroke) {
        const p = world(e);
        if (Math.hypot(p.x - lastMark.x, p.y - lastMark.y) > 9) {
          cue("pencil");
          lastMark = p;
          drag.stroke.push(p);
          preview = model.preview(null, drag.stroke);
        }
      } else {
        if (!preview && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < drag.threshold) return;
        preview = model.preview(
          {
            x: drag.pt.x + (e.clientX - drag.x) / board.scale,
            y: drag.pt.y + (e.clientY - drag.y) / board.scale,
          },
          null,
        );
      }
      redraw();
    };
    target.onpointerup = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      if (drag.stroke) model.sketch(drag.stroke);
      else if (!preview || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < drag.threshold) {
        clear();
        return;
      } else model.move(preview.grip);
      update();
    };
    target.onlostpointercapture = () => {
      if (drag) clear();
    };
  }
  grip.onkeydown = (e) => {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      e.key
    ];
    if (!dir) return;
    e.stopPropagation();
    e.preventDefault();
    const p = model.grip();
    model.move({ x: p.x + dir[0] * 29, y: p.y + dir[1] * 29 });
    update();
  };
  grip.onclick = (e) => {
    if (!e.detail) {
      send();
    }
  };
  function travel(progress: number, time: number, paused: boolean, normal: number) {
    now = time;
    freeze = paused;
    if (progress < 4.065 || progress > 4.455) {
      if (sketch || drag) clear();
      started = null;
      arrived = false;
    }
    const path = model.route();
    let t = normal,
      collecting = false,
      pluck = 0;
    if (started !== null && !preview) {
      // Preserve walking speed across routes. An orchard visit takes a beat.
      const elapsed = Math.max(time - started, 0),
        duration = path.length / 203;
      const dwell = path.stop ? 0.98 : 0;
      const pickup = duration * path.stop;
      collecting = elapsed >= pickup && elapsed < pickup + dwell;
      if (collecting && !picked) cue("apple");
      picked = collecting;
      if (dwell) pluck = step(pickup, pickup + dwell, elapsed);
      t =
        paused && time === started
          ? 1
          : Math.min(1, (elapsed - Math.min(dwell, Math.max(elapsed - pickup, 0))) / duration);
      if (t >= 1) {
        if (!paused) cue("delivery");
        arrived = true;
        started = null;
        t = 1;
      }
    }
    return { t, collecting, pluck, active: started !== null && !preview, arrived };
  }
  function show(
    view: View,
    progress: number,
    reduced: boolean,
    trip: ReturnType<typeof travel>,
    walker: Point,
  ) {
    board = view;
    const { scale, left, top, w, h } = view;
    const route = preview ?? model.route();
    const { active, t, collecting } = trip;
    const mid = preview?.grip ?? model.grip();
    const hot = progress >= 4.08 && progress <= 4.415;
    if (traceRequested && progress > 2.49) {
      drawAt = now;
      cue("pencil");
      traceRequested = false;
    }
    if (drawAt !== null && (progress < 2.48 || progress > 3.03 || freeze || now - drawAt > 1.58))
      drawAt = null;
    const reveal = drawAt === null ? 1 : step(0, 1.42, now - drawAt);
    const key = [
      drag?.stroke?.length,
      w,
      h,
      progress,
      reveal,
      left,
      top,
      scale,
      route.path,
      sketch,
      !!preview,
      active,
      arrived,
      freeze,
    ].join("/");
    const distance = Math.round((1 - route.length / cart.length) * 100);

    if (hot) {
      const pct =
        distance === 0
          ? "Same length as the road"
          : `${Math.abs(distance)}% ${distance > 0 ? "shorter" : "longer"} than the road`;
      const message = sketch
        ? "Draw across the grass."
        : preview
          ? "Let go to send her."
          : collecting
            ? "Picking apples…"
            : active
              ? model.via() && t < route.stop
                ? "To the orchard…"
                : "To the market…"
              : arrived
                ? model.via()
                  ? "Flour & apples delivered."
                  : "Flour delivered."
                : "Drag the red point.";
      if (message !== lastMessage) {
        result.textContent = message;
        lastMessage = message;
        status.textContent = `${message} ${pct}`;
      }
      if (comparison.textContent !== pct) comparison.textContent = pct;
    }

    if (progress >= 2.42) {
      const lifting = trip.collecting ? trip.pluck : 1;
      const anchor = { x: walker.x - 2, y: walker.y - 27 };
      const harvest = el("harvest");
      harvest.style.opacity = collecting ? "1" : "0";
      if (collecting)
        Array.from(harvest.children).forEach((apple, i) => {
          const k = step(i * 0.17, 0.62 + i * 0.17, lifting);
          place(
            apple,
            {
              x: blend(tree.x - 56 - i * 18, anchor.x, k),
              y: blend(tree.y - 56, anchor.y, k) - 81 * Math.sin(k * Math.PI),
            },
            (1 - k * 0.69) * 0.85,
          );
        });
      const pinned = Math.hypot(mid.x - walker.x, mid.y - walker.y + 22);
      grip.style.setProperty("--pin", String(active ? step(36, 82, pinned) : 1));
      const nearTree = Math.hypot(tree.x - walker.x, tree.y - walker.y + 28);
      el("stop").style.setProperty(
        "opacity",
        String(
          model.via() && !drag?.stroke
            ? step(3.88, 4.126, progress) * (active ? 0.17 + 0.83 * step(24, 70, nearTree) : 1)
            : 0,
        ),
      );
      if (active) {
        // The line is ink on the ground, so the walker occludes it.
        const d = t * route.length,
          tail = Math.max(0, d - 14);
        const next = route.at(Math.min(1, t + 0.02));
        const lift =
          Math.max(0, walker.y - next.y) /
          Math.max(0.1, Math.hypot(next.x - walker.x, next.y - walker.y));
        const ahead = Math.min(route.length, d + (9 + 29 * lift ** 4));
        const stroke = [tail, ahead - tail, route.length - ahead, route.length].join(" ");
        trail.setAttribute("stroke-dasharray", stroke);
        under.setAttribute("stroke-dasharray", stroke);
        ink(tread, route.length, tail / route.length, 2.3 / scale);
      }
    }
    if (previous === key) return;
    previous = key;
    document.body.classList.toggle("meadow", progress >= 2.59 && progress < 4.02);
    document.body.classList.toggle("following", view.close > 0.56 && !reduced);
    const display = step(4.04, 4.23, progress) * (1 - step(4.34, 4.49, progress));
    svg.style.opacity = String(1 - step(4.4, 4.57, progress));
    paint(el("roadLine"), step(2.59, 2.76, progress) * (1 - step(3.12, 3.25, progress)));
    paint(el("footLine"), step(3.29, 3.43, progress) * (1 - step(3.8, 3.97, progress)));
    paint(el("bothLine"), display);
    paint(grip, sketch ? 0 : display);
    paint(tools, display);
    paint(pad, hot && sketch ? 1 : 0);
    tools.inert = !hot;
    grip.inert = !hot || sketch;
    replay.textContent = freeze ? "Play walk" : active ? "Restart" : "Walk again";
    if (progress < 2.4 || progress > 4.58) {
      svg.style.visibility = "hidden";
      return;
    }
    svg.style.visibility = "visible";
    svg.setAttribute("viewBox", [left, top, w / scale, h / scale].join(" "));
    // Explicit lengths in the illustration's coordinate system keep the nib
    // and the line coincident at all crop ratios, including reverse scroll.
    const roadT = Math.min(reveal, step(2.521, 2.961, progress)),
      drawnIn = step(3.86, 4.192, progress);
    const roadFade = step(2.486, 2.55, progress) * (1 - step(3.136, 3.36, progress));
    const dots = step(3.88, 4.126, progress);
    const stroke = w < 570 ? 3.05 : 4.1;
    el("cartInk").style.opacity = String(roadFade);
    ink(long, cart.length, roadT, stroke / scale);
    ink(casting, cart.length, roadT, (stroke + 3.6) / scale);
    pacing.style.opacity = String(dots * 0.78);
    pacing.setAttribute("stroke-width", String(1.85 / scale));
    pacing.setAttribute("stroke-dasharray", `${4 / scale} ${6 / scale}`);
    if (lastPath !== route.path) {
      lastPath = route.path;
      for (const node of [under, trail, tread]) node.setAttribute("d", route.path);
    }
    const draft = sketch;
    const gesture = el("gesture");
    gesture.style.opacity = drag?.stroke ? "1" : "0";
    if (drag?.stroke) {
      gesture.setAttribute(
        "d",
        drag.stroke.map((p, i) => `${(i ? "L" : "M") + p.x} ${p.y}`).join(" "),
      );
      gesture.setAttribute("stroke-width", String(stroke / scale));
    }
    el("newInk").style.opacity = String(step(3.84, 3.9, progress));
    for (const line of [under, trail]) {
      line.style.opacity = draft ? (preview ? ".41" : ".18") : "1";
      const thickness = (stroke + (line === under ? 2.9 : 0)) / scale;
      if (!active) ink(line, route.length, drawnIn, thickness);
      else line.setAttribute("stroke-width", String(thickness));
    }
    tread.style.opacity = active ? ".92" : "0";
    // A real gap in the overlay, so the delivery is visible above the ink.
    const tip = el("tip");
    const writing = roadFade * (1 - step(0.97, 1, roadT));
    const second = step(3.81, 3.92, progress) * (1 - step(4.178, 4.23, progress));
    const point = drag?.stroke ? lastMark : writing > 0 ? cart.at(roadT) : route.at(drawnIn);
    const penScale = Math.min(1.05, Math.max(0.5, Math.min(h / 640, w / 790)));
    tip.style.opacity = String(drag?.stroke ? 1 : Math.max(writing, second));
    place(tip, point, penScale / scale);
    const sealSize = Math.min(w < 570 ? 0.72 : 0.93, scale * 2.63) / scale;
    for (const [id, p, alpha] of [
      ["origin", start, Math.max(roadFade, dots)],
      ["destination", end, Math.max(roadFade * step(0.88, 1, roadT), dots)],
      ["stop", tree, model.via() && !drag?.stroke ? dots : 0],
    ] as const) {
      const seal = el(id);
      if (id !== "stop") seal.style.opacity = String(alpha);
      place(seal, p, sealSize);
    }
    grip.style.left = `${(mid.x - left) * scale}px`;
    grip.style.top = `${(mid.y - top) * scale}px`;
    Object.assign(pad.style, {
      left: `${(435 - left) * scale}px`,
      top: `${(100 - top) * scale}px`,
      width: `${944 * scale}px`,
      height: `${765 * scale}px`,
    });
  }
  return {
    travel,
    update,
    show,
    trace() {
      traceRequested = true;
      drawAt = null;
    },
  };
}
export function survey(tex: Textures) {
  const model = plan(),
    tracks = trailMask();
  const people = village(tex, model.cart);
  const uniforms = {
    ...people.uniforms,
    arrival: { value: new T.Vector2() },
    track: { value: tracks.texture },
    repose: { value: 0 },
    cargo: { value: new T.Vector2() },
    rest: { value: tex.rest },
    facing: { value: 1 },
    field: { value: tex.empty },
    runner: { value: tex.walker },
    sheet: { value: new T.Vector4() },
    foot: { value: new T.Vector4() },
    seconds: { value: 0 },
  };
  let ui: ReturnType<typeof editor>,
    framing: { w: number; h: number; a: number; b: number } | undefined;
  let lastT: number | null = null,
    lastMove = -10;
  return {
    uniforms,
    model,
    attach(request: () => void, cue: Cue, signal: AbortSignal) {
      ui = editor(request, model, cue, signal);
    },
    edit(operation: "orchard" | "undo") {
      model[operation]();
      ui.update();
    },
    trace() {
      ui.trace();
    },
    position(at: number, clock: number, w: number, h: number, reduced: boolean, paused: boolean) {
      const aspect = w / h,
        narrow = step(1.34, 0.68, aspect);
      const s = step(3.02, 3.98, at),
        out = step(3.69, 4.27, at);
      const trip = ui.travel(at, clock, paused, s);
      const route = model.route();
      if (at > 2.16) {
        tracks.set(route);
        people.update(clock);
      }
      const walker = route.at(trip.t);
      const { x: X, y: Y } = walker;
      // All figures use survey units. Camera movement affects the whole
      // street equally, including a delivery playing on a narrow phone.
      const moved = lastT !== null && Math.abs(trip.t - lastT) * route.length > 0.075;
      if (moved) lastMove = clock;
      lastT = trip.t;
      const waiting = clock - lastMove;
      const resting =
        paused || reduced || trip.collecting || trip.t === 0 || trip.t >= 0.9995 || waiting > 0.24;
      uniforms.repose.value = resting ? 1 : 0;
      const delivered = trip.active ? step(0.976, 1, trip.t) : step(3.93, 4.022, at);
      const apples = model.via() && trip.t >= route.stop ? (trip.collecting ? trip.pluck : 1) : 0;
      uniforms.cargo.value.set(delivered, apples);
      uniforms.arrival.value.set(
        Number(trip.active) * step(0, 0.09, trip.t) * (1 - step(0.85, 1, trip.t)),
        trip.arrived ? 1 : Number(trip.active) * step(0.68, 1, trip.t),
      );
      uniforms.facing.value =
        route.at(Math.min(1, trip.t + 0.015)).x < route.at(Math.max(0, trip.t - 0.015)).x - 3
          ? -1
          : 1;
      const full = Math.max(w / 1671, h / 941);
      let fit = Math.min(w / (1550 - 260 * narrow), h / (1010 + 720 * narrow));
      let midY = h * (0.5 - 0.032 * narrow);
      if (aspect <= 1.05) {
        // Reserve actual text height on short phones and tablets.
        if (!framing || framing.w !== w || framing.h !== h) {
          const heading = el("bothLine"),
            actions = el("tools");
          framing = { w, h, a: heading.offsetTop + heading.offsetHeight, b: actions.offsetTop };
        }
        const space = Math.max(160, framing.b - framing.a - 20);
        fit = Math.min(fit, space / 870);
        midY = (framing.a + framing.b) * 0.5;
      }
      const pan = step(3.005, 3.44, at) * (1 - step(3.58, 4.17, at));
      const closer = pan * (reduced ? 0 : 1);
      // On a phone the first high view is a printed strip. Follow at eye level
      // through the grass before pulling back to fit both ends of the journey.
      const base = blend(
        Math.min(full, w / (1480 - 155 * narrow), h / 846),
        full,
        step(1.42, 1.54, aspect) * (1 - step(1.87, 2, aspect)),
      );
      const near = Math.max(full, Math.min(w / 338, h / 386) * 1.18);
      const scale = blend(blend(base, near, closer), fit, out);
      const width = w / scale,
        height = h / scale;
      function lock(x: number, sz: number, max: number) {
        return sz > max ? max / 2 : T.MathUtils.clamp(x, sz / 2, max - sz / 2);
      }
      const follow = Number(!reduced) * step(3.004, 3.25, at) * (1 - step(3.74, 4.18, at));
      const x = blend(835 + 40 * narrow, X + 38 - 20 * narrow, follow);
      const y = blend(470, Y - 40, follow);
      const centerX = blend(
        lock(x, width, 1671),
        852 + 15 * narrow + (aspect > 1.05 ? 86 * step(1.58, 1.14, aspect) : 0),
        out,
      );
      const centerY = blend(lock(y, height, 941), 477 + (0.5 - midY / h) * height, out);
      const left = centerX - width / 2,
        top = centerY - height / 2;
      const view = { scale, left, top, w, h, close: closer };
      uniforms.sheet.value.set(left, top, width, height);
      uniforms.foot.value.set(
        X,
        Y,
        trip.t,
        resting || waiting > 0.142 ? 1 : Math.floor(trip.t * route.length * 0.105 + 0.5) % 8,
      );
      uniforms.seconds.value = clock;
      ui.show(view, at, reduced, trip, walker);
      return { x: (317 - left) / width - 0.5, y: 0.5 - (741 - top) / height, scale: 1 / height };
    },
  };
}
