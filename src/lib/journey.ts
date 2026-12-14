function clamp(t: number, min: number, max: number) {
  return Math.max(min, Math.min(max, t));
}
export const stops = [0, 1, 2, 2.98, 4.32, 5.66, 6.94];
export const views = ["valley", "wheel", "drawing", "road", "path", "book", "workshop"];
export const last = stops[stops.length - 1];
export const nextIndex = (v: number) => stops.findIndex((t) => v < t - 0.09);
export const previousIndex = (v: number) => stops.findLastIndex((t) => v > t + 0.09);
export function journey(direct = false) {
  // Give the road a full screen of travel. The two maps are inverses so
  // a deep link, a chapter jump and the scrollbar reach exactly the same place.
  const space = direct ? 0 : 0.68;
  const ratioAt = (value: number) =>
    (value + space * clamp((value - 2.49) / 0.5, 0, 1)) / (last + space);
  const progressAt = (fraction: number) => {
    const s = fraction * (last + space);
    return clamp(s - space * clamp((s - 2.49) / (0.5 + space), 0, 1), 0, last);
  };
  return { ratioAt, progressAt };
}

/** Distance is relative to the resting workshop, independent of event frequency. */
export function shouldFoldSketch(distanceFromWorkshop: number, height: number) {
  return distanceFromWorkshop >= clamp(height * 0.24, 112, 220);
}
