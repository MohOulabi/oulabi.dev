export type Point = { x: number; y: number };
export type Route = ReturnType<typeof measure>;
type Diagram = ReturnType<ReturnType<typeof createDiagramStore>["getState"]>["doc"];

import { createDiagramStore, type Op } from "@drawsmith/core/edit";
import * as T from "three";

const P = (x: number, y: number) => ({ x, y });
export const start = P(530, 819),
  end = P(1250, 216),
  tree = P(769, 262);
const gate = P(635, 794),
  step = P(605, 813);
export const original = P(861, 451);
const road = [
  P(782, 805),
  P(968, 769),
  P(1126, 708),
  P(1241, 649),
  P(1322, 545),
  P(1370, 435),
  P(1360, 333),
  P(1310, 261),
];
const node = (id: string, label: string, pt: Point) => ({ id, label, ...pt });
const initial: Diagram = {
  version: 1,
  kind: "flowchart",
  nodes: [node("mill", "The mill", start), node("market", "Market", end)],
  edges: [
    { id: "road", label: "Cart road", from: "mill", to: "market", waypoints: road },
    {
      id: "foot",
      label: "Footpath",
      from: "mill",
      to: "market",
      waypoints: [step, gate, original],
    },
  ],
};
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// Use the same arc-length parametrisation for the survey distance, ink,
// traveller and footprints. The route follows the real Drawsmith edges.
export function measure(points: Point[]) {
  const curve = new T.CatmullRomCurve3(
    points.map((p) => new T.Vector3(p.x, p.y, 0)),
    false,
    "centripetal",
  );
  const samples = curve.getPoints((points.length - 1) * 18);
  const distance = [0];
  for (let i = 1; i < samples.length; i++)
    distance.push(distance[i - 1] + gap(samples[i - 1], samples[i]));
  const length = distance[distance.length - 1];
  const path = samples
    .map((p, i) => `${(i ? "L" : "M") + p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  function at(t: number) {
    if (t <= 0) return P(points[0].x, points[0].y);
    if (t >= 1) return P(points[points.length - 1].x, points[points.length - 1].y);
    const d = t * length;
    let a = 0,
      b = distance.length - 1;
    while (b - a > 1) {
      const mid = (a + b) >> 1;
      if (distance[mid] > d) b = mid;
      else a = mid;
    }
    const k = (d - distance[a]) / Math.max(0.00001, distance[b] - distance[a]);
    const x = samples[a].x,
      y = samples[a].y;
    return P(x + (samples[b].x - x) * k, y + (samples[b].y - y) * k);
  }
  return { at, length, path, distance };
}
const read = (doc: Diagram, id: string) => {
  const point = (id: string) => {
    const node = doc.nodes.find((n) => n.id === id);
    if (node?.x === undefined || node.y === undefined) throw new Error(`Unplaced stop ${id}`);
    return P(node.x, node.y);
  };
  const edge = doc.edges.find((e) => e.id === id);
  const way = doc.edges.find((e) => e.id === "fruit");
  if (!edge) throw new Error(`Missing path ${id}`);
  const points = [point(edge.from), ...(edge.waypoints ?? []), point(edge.to)];
  const count = points.length - 1;
  if (id === "foot" && way) points.push(...(way.waypoints ?? []), point(way.to));
  const line = measure(points);
  return { ...line, stop: id === "foot" && way ? line.distance[count * 18] / line.length : 0 };
};

// Clip pen marks to the usable meadow, protecting the buildings and the
// edge of the river. Keep a corridor clear at the gap in the stone wall.
function field(p: Point) {
  const x = clamp(Math.round(p.x), 657, 1240);
  const low = 165 + Math.max(0, 800 - x) * 0.79 + Math.max(0, x - 1140) * 0.61;
  const high = 759 - 0.0004 * (x - 657) ** 2;
  return P(x, clamp(Math.round(p.y), Math.ceil(low), Math.floor(high)));
}
function simplify(stroke: Point[]) {
  const marks = stroke.map(field);
  if (gap(marks[0], end) < gap(marks[marks.length - 1], end)) marks.reverse();
  const selected = [];
  for (const p of marks) {
    if (gap(p, gate) < 50 || gap(p, end) < 54) continue;
    if (!selected.length || gap(p, selected[selected.length - 1]) > 58) selected.push(p);
    if (selected.length === 24) break;
  }
  return selected.length ? selected : [field(marks[Math.floor(marks.length / 2)])];
}

export function plan() {
  const store = createDiagramStore({ doc: initial });
  const cart = read(initial, "road");
  const get = () => store.getState();
  const edge = () => {
    const foot = get().doc.edges.find((e) => e.id === "foot");
    if (!foot?.waypoints) throw new Error("Missing footpath");
    return { ...foot, waypoints: foot.waypoints };
  };
  const points = () => edge().waypoints.slice(2);
  // Store the previous shortcut with the detour itself. Undo/redo can
  // rebuild objects, so a reference to an earlier edge is not sufficient.
  const shortcut = () => {
    const saved = get().doc.nodes.find((n) => n.id === "orchard")?.meta?.shortcut;
    return Array.isArray(saved)
      ? saved.filter(
          (value): value is Point =>
            !!value &&
            typeof value === "object" &&
            "x" in value &&
            "y" in value &&
            typeof value.x === "number" &&
            typeof value.y === "number",
        )
      : [original];
  };
  const index = () => Math.floor(points().length / 2);
  const grip = () => points()[index()];
  const via = () => edge().to === "orchard";
  let route = read(initial, "foot");
  function commit(marks: Point[], orchard: boolean) {
    const ops: Op[] = [];
    if (orchard && !via())
      ops.push({
        op: "add",
        node: {
          ...node("orchard", "Orchard", tree),
          meta: { shortcut: points().map(({ x, y }) => ({ x, y })) },
        },
      });
    ops.push({
      op: "update",
      id: "foot",
      set: { to: orchard ? "orchard" : "market", waypoints: [step, gate, ...marks] },
    });
    if (orchard && !via())
      ops.push({
        op: "connect",
        from: "orchard",
        to: "market",
        edge: { id: "fruit", label: "Apples to market", waypoints: [P(964, 188)] },
      });
    if (!orchard && via()) ops.push({ op: "remove", id: "orchard" });
    if (!store.apply(ops).ok) throw new Error("Drawsmith refused the route edit");

    route = read(get().doc, "foot");
  }
  function marksAt(pt: Point) {
    const marks = points();
    const p = field(pt);
    marks[index()] = via() ? P(p.x, Math.max(315, p.y)) : p;
    return marks;
  }
  return {
    cart,
    get,
    via,
    grip,
    route: () => route,
    original: () => !via() && points().length === 1 && !gap(grip(), original),
    move: (p: Point) => commit(marksAt(p), via()),
    sketch: (stroke: Point[]) => commit(simplify(stroke), false),
    preview(...[pt, stroke]: [Point, null] | [null, Point[]]) {
      const marks = stroke ? simplify(stroke) : marksAt(pt);
      const branch = via() && !stroke;
      const line = measure([
        start,
        step,
        gate,
        ...marks,
        ...(branch ? [tree, P(964, 188)] : []),
        end,
      ]);
      return { ...line, stop: 0, grip: marks[Math.floor(marks.length / 2)] };
    },
    orchard() {
      commit(via() ? shortcut() : [P(714, 538)], !via());
    },
    reset() {
      commit([original], false);
    },
    undo() {
      store.undo();
      route = read(get().doc, "foot");
    },
    redo() {
      store.redo();
      route = read(get().doc, "foot");
    },
  };
}

// A small distance field is built only after an edit. The first channel
// carries progress, the second wear, the third alternating left/right prints.
export function trailMask() {
  const w = 1024,
    h = 576;
  const pixels = new Uint8Array(w * h * 4);
  const tex = new T.DataTexture(pixels, w, h);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  let current: Route | undefined;
  function stamp(a: Point, t: number, r: number, print: boolean) {
    const x = (a.x * w) / 1671,
      y = ((941 - a.y) * h) / 941;
    for (let j = Math.floor(y - r); j <= y + r; j++)
      for (let i = Math.floor(x - r); i <= x + r; i++) {
        const alpha = clamp((1 - Math.hypot(i - x, j - y) / r) * 1.8, 0, 1);
        if (alpha === 0) continue;
        const k = (j * w + i) * 4;
        if (print) pixels[k + 2] = Math.max(pixels[k + 2], 255 * alpha);
        else if (pixels[k + 1] < alpha * 255) {
          pixels[k] = 255 * t;
          pixels[k + 1] = 255 * alpha;
          pixels[k + 3] = 255;
        }
      }
  }
  return {
    texture: tex,
    set(route: Route) {
      if (current === route) return;
      current = route;
      pixels.fill(0);
      for (let i = 110; i < route.length - 14; i++) {
        const t = i / route.length,
          a = route.at(t),
          b = route.at(t + 0.001);
        stamp(a, t, 5.9 + Math.cos(i * 0.07), false);
        if (i % 19 === 0) {
          const s = i % 38 === 0 ? 3 : -3;
          stamp(P(a.x + (a.y - b.y) * s, a.y + (b.x - a.x) * s), t, 1.95, true);
        }
      }
      tex.needsUpdate = true;
    },
  };
}
