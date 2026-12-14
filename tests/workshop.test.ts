import { expect, test } from "bun:test";
import { projects as portfolio } from "@/content/site";
import { sketches as projects } from "@/content/sketches";
import { dispatch } from "@/gl/workshop/theatre";
import { plan } from "@/lib/itinerary";
import { matchup } from "@/lib/tournament";

test("the four sketches point at different illustrated scenes and real articles", () => {
  expect(new Set(projects.map((p) => p.image)).size).toBe(4);
  for (const p of projects) {
    expect(portfolio.filter((item) => item.slug === p.id)).toHaveLength(1);
    expect(p.question).toBeTruthy();
  }
});

test("the first crossing stops after two and the other four go in pairs", () => {
  const positions = (age: number, queued: boolean) =>
    Array.from({ length: 6 }, (_, i) => dispatch(i, age, queued));
  expect(positions(30, false)).toEqual([1, 1, 0, 0, 0, 0]);
  expect(positions(0, true)).toEqual(positions(30, false));
  expect(positions(1.4, true)).toEqual([1, 1, 1, 1, 0, 0]);
  expect(positions(3, true)).toEqual([1, 1, 1, 1, 1, 1]);
  for (const queued of [false, true]) {
    let prior = positions(0, queued);
    for (let n = 1; n < 350; n++) {
      const x = positions(n * 0.01, queued);
      expect(x.filter((v) => v > 0 && v < 1).length).toBeLessThanOrEqual(2);
      expect(x.every((v, i) => v >= prior[i] && v <= 1)).toBeTrue();
      prior = x;
    }
  }
});
test("each possible semi-final combination advances exactly those two teams", () => {
  for (const left of matchup([])) {
    for (const right of matchup([left])) {
      expect([2, 3]).toContain(right);
      const final = matchup([left, right]);
      expect(final).toEqual([left, right]);
      for (const champion of final) expect(matchup([left, right, champion])).toEqual([]);
    }
  }
});
test("the workshop orchard edit and undo keep a visitor’s custom path and the cart road", () => {
  const doc = plan();
  doc.move({ x: 720, y: 518 });
  const original = doc.route().path;
  const road = doc.cart.path;
  doc.orchard();
  expect(doc.via()).toBeTrue();
  expect(doc.route().path).not.toBe(original);
  doc.undo();
  expect(doc.route().path).toBe(original);
  expect(doc.cart.path).toBe(road);
});
