import * as T from "three";
import { axle, box, crop, cyl, group, m, obj, PI, rand } from "@/gl/mill/craft";
import type { Kit } from "@/gl/types";

// Each course slopes out by a few centimeters. The arc is registered to the
// barrel in the painting so sunlight catches its ridge from either side.
export function roof(
  house: T.Group,
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  rise: number,
  light: boolean,
) {
  const { tex, dk, beam, wood, blue, honey, bolt } = k;
  const run = d / 2,
    len = Math.hypot(run, rise),
    a = Math.atan2(rise, run);
  const nc = Math.round(w / 0.405),
    nr = Math.round(len / 0.437);
  const tw = w / nc,
    th = len / nr;
  const glaze = m(light ? 0xf6fcff : 0xe4edff, { map: tex.tiles, side: T.DoubleSide });
  const shadow = m(0x1a2441),
    ridge = m(0xa1c4f7, { map: tex.tiles });
  const _cap = m(0x453327),
    eaves = m(0xffdfc1, { map: tex.carving });
  const iron = m(0x373048);
  for (const side of [-1, 1]) {
    const frame = group(house, x, y + rise * 0.5, z + side * run * 0.5);
    frame.rotation.x = side * a;
    box(frame, shadow, 0, -0.041, 0, w, 0.147, len);
    const sections = [0, 0.04, 0.125, 0.21, 0.3, 0.37, 0.401, 0.5, 0.655, 0.83, 0.925, 1];
    const heights = [
      0.025, 0.057, 0.081, 0.089, 0.076, 0.046, 0.029, 0.019, 0.009, 0.011, 0.014, 0.025,
    ];
    for (let i = 0; i < nc; i++) {
      const px = -w / 2 + tw * i;
      for (let j = 0; j < nr; j++) {
        const left = (i + (light ? 0 : 4)) % 12,
          top = (j + Math.floor(i / 12) * 3 + (side === -1 ? 2 : 0)) % 8;
        const cr = rand() * 0.012,
          vy = 0.041 + rand() * 0.005;
        const geo = new T.BufferGeometry(),
          pos = [],
          ind = [],
          uv = [];
        for (let row = 0; row < 3; row++) {
          for (let u = 0; u < sections.length; u++) {
            const s = sections[u];
            const o =
              row === 2 ? 0.005 : heights[u] * (row ? 0.98 : 0.81) + (row === 0 ? 0 : 0.025) + cr;
            pos.push(
              px + s * tw,
              vy + o,
              side * (-len * 0.5 + (j + Math.min(1, row)) * th + (row ? 0.027 + cr : -0.004)),
            );
            uv.push(
              (left + 0.004 + s * 0.99) / 12,
              1 - (top + (row === 0 ? 0.012 : row === 1 ? 0.927 : 0.995)) / 8,
            );
            const q = row * sections.length + u,
              n = sections.length;
            if (row < 2 && u < n - 1) {
              if (side > 0) ind.push(q, q + n, q + 1, q + 1, q + n, q + n + 1);
              else ind.push(q, q + 1, q + n, q + 1, q + n + 1, q + n);
            }
          }
        }
        geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
        geo.setIndex(ind);
        geo.computeVertexNormals();
        obj(frame, geo, glaze);
      }
      if (i % 2 === 0) {
        const end = beam(
          frame,
          px + 0.11,
          -0.23,
          side * (len * 0.5 - 0.43),
          1.14,
          0.153,
          0.143,
          wood,
        );
        end.rotation.y = PI / 2;
        axle(frame, dk, px + 0.11, -0.225, side * (len * 0.5 + 0.143), 0.039, 0.024, 8);
        axle(frame, bolt, px + 0.11, -0.225, side * (len * 0.5 + 0.162), 0.018, 0.021, 8);
      }
    }
    for (let j = -1; j < 2; j += 2) {
      const bar = beam(frame, j * w * 0.493, -0.05, 0, len, 0.19, 0.14, wood);
      bar.rotation.y = PI / 2;
      const verge = obj(
        frame,
        crop(new T.CylinderGeometry(0.085, 0.082, len + 0.05, 12), 0.248, 0.01, 0.044, 0.97),
        glaze,
        j * (w / 2 - 0.009),
        0.084,
        0,
      );
      verge.rotation.x = PI / 2;
    }
    obj(
      frame,
      crop(new T.BoxGeometry(w + 0.022, 0.166, 0.16), 0.005, 0.162, 0.986, 0.08),
      eaves,
      0,
      -0.08,
      side * (len * 0.5 - 0.055),
    );
    beam(frame, 0, -0.165, side * (len * 0.5 - 0.199), w, 0.104, 0.124, honey);
  }
  const count = Math.ceil(w / 0.49);
  for (let i = 0; i < count; i++) {
    const g = crop(
      new T.CylinderGeometry(0.158, 0.138, w / count + 0.04, 12),
      0.084 * (i % 9),
      0.12 * (i % 7),
      0.062,
      0.116,
    );
    const o = obj(house, g, ridge, x - w / 2 + ((i + 0.5) * w) / count, y + rise + 0.103, z);
    o.rotation.z = -PI / 2;
  }
  for (const s of [-1, 1]) {
    const shape = new T.Shape();
    shape.moveTo(-run, 0);
    shape.lineTo(run, 0);
    shape.lineTo(0, rise);
    const g = new T.ShapeGeometry(shape),
      uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.25 + (0.41 * uv.getX(i)) / d, 0.53 + (0.25 * uv.getY(i)) / rise);
    obj(
      house,
      g,
      m(0xd3d2e0, { map: tex.materials, side: T.DoubleSide }),
      x + s * (w / 2 - 0.57),
      y - 0.05,
      z,
    ).rotation.y = (s * PI) / 2;
    const edge = x + s * (w / 2 + 0.015);
    for (const [r, thick, mat, off] of [
      [0.171, 0.082, iron, 0],
      [0.133, 0.092, bolt, 0.026],
      [0.092, 0.078, blue, 0.051],
      [0.049, 0.062, bolt, 0.089],
    ] as const) {
      const o = cyl(house, mat, edge + s * off, y + rise + 0.108, z, r, r, thick, 12);
      o.rotation.z = PI / 2;
    }
  }
}
