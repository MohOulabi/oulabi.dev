import { expect, test } from "bun:test";
import { journey, last, shouldFoldSketch } from "@/lib/journey";

test("chapter links and physical scrolling agree in both directions", () => {
  for (const direct of [false, true]) {
    const { progressAt, ratioAt } = journey(direct);
    for (let i = 0; i <= 100; i++) {
      const fraction = i / 100;
      expect(ratioAt(progressAt(fraction))).toBeCloseTo(fraction, 8);
    }
    expect(progressAt(-0.1)).toBe(0);
    expect(progressAt(1.1)).toBe(last);
  }
});

test("a nudge leaves the sheet open, a deliberate return folds it", () => {
  for (const height of [375, 740, 844, 1440]) {
    for (const distance of [-120, 0, 1, 25, 100])
      expect(shouldFoldSketch(distance, height)).toBeFalse();
    for (const distance of [230, 485, 900]) expect(shouldFoldSketch(distance, height)).toBeTrue();
  }
});
