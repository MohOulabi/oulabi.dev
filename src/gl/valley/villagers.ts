import * as T from "three";
import { step } from "@/gl/mill/craft";
import type { Textures } from "@/gl/types";
import type { Route } from "@/lib/itinerary";
import { measure } from "@/lib/itinerary";

// Registration points at the soles, measured in the two painted sheets.
// Keep the crop and the units per pixel fixed through the entire stride.
const soles = [
  [171, 294, 472, 293, 801, 292, 1103, 294],
  [169, 606, 476, 604, 800, 606, 1106, 603],
  [167, 918, 474, 915, 796, 917, 1100, 916],
  [171, 1230, 474, 1228, 799, 1227, 1103, 1228],
];
const types = [-1, 3, 0, 2, 1, 0];
const phase = (n: number) => n - Math.floor(n);
export function village(tex: Textures, road: Route) {
  const townspeople = types.map(() => new T.Vector4());
  const crop = types.map(() => new T.Vector4());
  const uniforms = {
    town: { value: tex.village },
    wagon: { value: tex.cart },
    townspeople: { value: townspeople },
    crop: { value: crop },
  };
  // Stay in the outer lane up to the last bend, then take the paved
  // spur into the stone arch. The near tree screens the other end.
  const lane = [
    { x: 782, y: 858 },
    { x: 797, y: 826 },
  ];
  for (let j = 0; j <= 65; j++) {
    const u = 0.226 + (0.608 * j) / 65;
    const a = road.at(u),
      b = road.at(u + 0.003);
    const k = (9 + 7 * step(0.25, 0.44, u)) / Math.hypot(b.x - a.x, b.y - a.y);
    lane.push({ x: a.x - (b.y - a.y) * k, y: a.y + (b.x - a.x) * k });
  }
  lane.push({ x: 1385, y: 340 }, { x: 1387, y: 305 }, { x: 1407, y: 282 }, { x: 1426, y: 263 });
  const promenade = measure(lane);
  // Carts take the left fork into the loading passage beside the last
  // red canopy. Pedestrians continue to the open arch on the right.
  const freight = measure([
    ...lane.slice(0, -4),
    { x: 1385, y: 338 },
    { x: 1374, y: 290 },
    { x: 1359, y: 260 },
    { x: 1357, y: 231 },
  ]);
  const arcades = measure([
    { x: 1154, y: 115 },
    { x: 1145, y: 151 },
    { x: 1128, y: 157 },
    { x: 1083, y: 142 },
    { x: 1030, y: 119 },
    { x: 985, y: 102 },
    { x: 941, y: 95 },
    { x: 921, y: 86 },
  ]);
  const offsets = [0.24, 0.43, 0.682, 0.802, 0.961];
  function update(time: number) {
    for (let i = 0; i < types.length; i++) {
      const market = i === 5;
      // A single shopper comes from the passage between awnings, crosses
      // the stalls and leaves under the trees. The next shopper waits.
      const cycle = time / 13.7 + 0.31;
      const u = market ? Math.min(1, phase(cycle) * 1.32) : phase(time / 31.8 + offsets[i]);
      const { x, y } = (market ? arcades : i === 0 ? freight : promenade).at(u);
      const alpha = step(0, market ? 0.113 : 0.045, u) * (1 - step(market ? 0.868 : 0.962, 1, u));
      const frame = Math.floor(time * (market ? 3.3 : 4.6) + i * 1.31) % 4;
      const kind = market ? Math.floor(cycle) % 4 : types[i];
      if (kind === -1) {
        // Two actual illustrations of the laden wagon. Only its heading
        // changes. The harness and the donkey always have the same scale.
        const away = u > 0.579;

        townspeople[i].set(x, y, u > 0.866 ? -0.169 : 0.169, alpha);
        crop[i].set(
          (away ? 222 : 221) + 443.5 * frame,
          away ? 764 : 313,
          away ? 170 : 203,
          away ? 302 : 211,
        );
      } else {
        const registration = soles[kind];
        const scale = (market ? 0.108 : 0.113 + 0.012 * (1 - u)) * (kind === 3 ? 0.927 : 1);
        townspeople[i].set(x, y, market ? -scale : scale, alpha);
        crop[i].set(registration[2 * frame], registration[2 * frame + 1], 113, 283);
      }
    }
  }
  return { uniforms, update };
}
