import { expect, test } from "bun:test";
import { end, plan, start, tree } from "@/lib/itinerary";

const stroke = [
  { x: 629, y: 791 },
  { x: 780, y: 646 },
  { x: 913, y: 596 },
  { x: 958, y: 389 },
  { x: 1098, y: 310 },
  { x: 1248, y: 225 },
];
test("the shortcut and cart road join the same two places", () => {
  const map = plan();
  expect(map.route().length).toBeLessThan(map.cart.length);
  for (const line of [map.cart, map.route()]) {
    expect(line.at(0)).toEqual(start);
    expect(line.at(1)).toEqual(end);
  }
});
test("adding an orchard connects both legs and is one step in history", () => {
  const map = plan();
  const initial = map.get().doc;
  map.orchard();
  const { doc } = map.get();
  expect(doc.nodes.map((n) => n.id)).toEqual(["mill", "market", "orchard"]);
  expect(doc.edges.map((e) => [e.from, e.to])).toEqual([
    ["mill", "market"],
    ["mill", "orchard"],
    ["orchard", "market"],
  ]);
  expect(map.route().at(map.route().stop)).toEqual(tree);
  expect(map.route().at(1)).toEqual(end);
  map.undo();
  expect(map.get().doc).toEqual(initial);
  expect(map.get().canUndo).toBe(false);
  map.redo();
  expect(map.get().doc).toEqual(doc);
});
test("skipping a restored orchard recovers the previous freehand line", () => {
  const map = plan();
  map.sketch(stroke);
  const line = map.route().path;
  map.orchard();
  map.move({ x: 856, y: 413 });
  map.undo();
  map.undo();
  map.redo();
  map.redo();
  map.orchard();
  expect(map.route().path).toBe(line);
});
test("each freehand gesture matches the preview, including reverse drawing", () => {
  const map = plan();
  const line = map.preview(null, stroke);
  map.sketch(stroke);
  expect(map.route().path).toBe(line.path);
  expect(map.route().path).toBe(map.preview(null, [...stroke].reverse()).path);
  map.undo();
  expect(map.original()).toBe(true);
});
test("reset and undo preserve edits and never change the cart road", () => {
  const map = plan();
  const road = map.get().doc.edges[0];
  map.move({ x: 750, y: 358 });
  map.orchard();
  const line = map.route().path;
  map.reset();
  expect(map.original()).toBe(true);
  map.undo();
  expect(map.route().path).toBe(line);
  expect(map.get().doc.edges[0]).toEqual(road);
});
