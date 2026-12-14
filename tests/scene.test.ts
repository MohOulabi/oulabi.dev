import { expect, test } from "bun:test";
import { mixAt, musicLevel } from "@/audio/score";
import { village } from "@/gl/valley/villagers";
import { end, plan, start } from "@/lib/itinerary";

test("the mill, page and walk each have a different mix on a shared clock", () => {
  const valley = mixAt(0),
    mill = mixAt(1),
    book = mixAt(2),
    road = mixAt(2.98),
    walk = mixAt(3.54),
    map = mixAt(4.32);
  expect(mill.river).toBeGreaterThan(valley.river);
  expect(mill.timber).toBeGreaterThan(valley.timber);
  expect(book.river).toBe(0);
  expect(book.keys).toBeGreaterThan(mill.keys);
  expect(book.graphite).toBeGreaterThan(road.graphite);
  expect(walk.pace).toBeGreaterThan(road.pace);
  expect(map.keys).toBeGreaterThan(walk.keys);
  expect(mixAt(1, 1).river).toBeLessThan(mill.river);
  expect(mixAt(1)).toEqual(mill);
});

test("scrubbing each way returns to the same gains without a hard cut", () => {
  const mix = Array.from({ length: 695 }, (_, i) => mixAt(i * 0.01));
  let peakStep = 0;
  for (let i = 694; i > 0; i--) {
    const back = mixAt(i * 0.01);
    expect(back).toEqual(mix[i]);
    for (const key of Object.keys(back) as (keyof typeof back)[]) {
      peakStep = Math.max(peakStep, Math.abs(back[key] - mix[i - 1][key]));
    }
  }
  expect(peakStep).toBeLessThan(0.04);
});

test("the cart keeps its aspect and the walkers keep their spacing across full cycles", () => {
  const crowd = village({}, plan().cart);
  const poses = crowd.uniforms.townspeople.value;
  let minClearance = Infinity;
  const widths = new Set(),
    directions = new Set();
  for (let i = 0; i < 38 * 30; i++) {
    crowd.update(i / 30);
    const cart = poses[0];
    widths.add(Math.abs(cart.z));
    directions.add(Math.sign(cart.z) * crowd.uniforms.crop.value[0].w);
    for (const [i, p] of poses.entries()) {
      if (p.w <= 0.01) continue;
      const radius = i === 0 ? 36 : 14;
      for (const mark of [start, end, ...poses.slice(i + 1)]) {
        if ("w" in mark && typeof mark.w === "number" && mark.w <= 0.01) continue;
        const spacing = Math.hypot(mark.x - p.x, mark.y - p.y);
        minClearance = Math.min(minClearance, spacing - radius - ("w" in mark ? 14 : 32));
      }
    }
  }
  expect(widths.size).toBe(1);
  expect(directions.size).toBe(3);
  expect(minClearance).toBeGreaterThan(0);
});

test("scroll from ink to the open window lifts the outdoor sounds", () => {
  const page = mixAt(5.66),
    room = mixAt(6.94);
  expect(page.river).toBeLessThan(room.river);
  expect(page.birds).toBeLessThan(room.birds);
  expect(room.pace).toBe(0);
  expect(musicLevel(6.1)).toBeLessThan(musicLevel(6.94));
  expect(musicLevel(2.78)).toBeLessThan(musicLevel(3.54));
  let previous = musicLevel(0);
  for (let i = 0; i < 695; i++) {
    const next = musicLevel(i * 0.01);
    expect(Math.abs(previous - next)).toBeLessThan(0.02);
    previous = next;
  }
});
test("a single shopper crosses the stalls and only disappears in the passage or at the trees", () => {
  const crowd = village({}, plan().cart);
  const actors = crowd.uniforms.townspeople.value;
  let traversal = 0;
  for (let i = 0; i < 42 * 30; i++) {
    crowd.update(i / 30);
    const shoppers = actors.filter((p) => p.y < 181 && p.w > 0);
    expect(shoppers.length).toBeLessThanOrEqual(1);
    for (const p of shoppers) {
      if (p.x > 986 && p.x < 1128) {
        traversal++;
        expect(p.w).toBe(1);
      }
    }
  }
  expect(traversal).toBeGreaterThan(250);
});
