import * as T from "three";
import { cyl, group, m, obj, PI, step } from "@/gl/mill/craft";
import type { Kit } from "@/gl/types";

// A woven banner. Stitching, embroidered hem and the wheel maker's seal share
// one coordinate system with the cut of the cloth, including the fork.
function brocade() {
  let seed = 105;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const cloth = document.createElement("canvas");
  cloth.width = 1536;
  cloth.height = 320;
  const context = cloth.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  const c = context;
  const silk = c.createLinearGradient(0, 0, 0, 320);
  for (const [y, col] of [
    [0, "#762130"],
    [0.06, "#cc1827"],
    [0.26, "#fa4126"],
    [0.52, "#ee2d25"],
    [0.84, "#cb1029"],
    [1, "#810e22"],
  ] as const)
    silk.addColorStop(y, col);
  c.fillStyle = silk;
  c.fillRect(0, 0, 1536, 320);
  function path(d: string, stroke: string | null, width: number, fill: string | null = null) {
    const line = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(line);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(line);
    }
  }
  // Pigment scuffs and long, irregular bands of highlights on the weave.
  for (let i = 0; i < 2100; i++) {
    c.fillStyle = random() < 0.5 ? "rgba(87,3,40,0.114)" : "rgba(255,250,185,0.094)";
    c.fillRect(random() * 1536, random() * 320, 4 + random() ** 4 * 134, random() ** 4 * 6 + 0.4);
  }
  const gold = "#ffcd73",
    ivory = "#fff0bf",
    shadow = "#811224";
  for (const side of [-1, 1]) {
    c.save();
    if (side === -1) {
      c.translate(0, 320);
      c.scale(1, -1);
    }
    for (const [y, h, tint] of [
      [0, 4, "#301632"],
      [4, 7, "#ffb052"],
      [15, 4, shadow],
      [19, 4, gold],
      [25, 2, shadow],
    ] as const) {
      c.fillStyle = tint;
      c.fillRect(0, y, 1536, h);
    }
    c.setLineDash([6, 6]);
    path("M0,12H1536", ivory, 2);
    c.setLineDash([]);
    for (let i = 0; i < 22; i++) {
      c.save();
      c.translate(16 + i * 72, 28);
      path("M-16,0 L0,11 L16,0 L0,5Z", null, 0, gold);
      c.restore();
    }
    path("M0,13 L336,159 L287,159 L0,31 Z", shadow, 4, gold);
    path("M0,20 L312,159", ivory, 4);
    c.restore();
  }
  c.save();
  c.translate(1192, 160);
  // Eight petals echo all eight facets of the bronze wheel bearing.
  path(
    "M-431 0 L-158 -6 L-133 -25 L-102 0 L-133 25 L-158 6Z M268 0 L147 -6 L132 -25 L104 0 L132 25 L147 6Z",
    shadow,
    3,
    gold,
  );
  for (let i = 0; i < 8; i++) {
    c.rotate(PI / 4);
    path("M0 -120 L29 -69 L69 -69 L42 -42 L0 -56 L-42 -42 L-69 -69 L-29 -69Z", shadow, 3, ivory);
    path("M0 -107 L15 -71 L0 -62 L-15 -71 Z", null, 0, "#ee9f32");
    path("M0 -51 Q19 -36 0 -9 Q-19 -36 0 -51Z", null, 0, ivory);
  }
  c.restore();
  for (let i = 0; i < 4; i++) path(`M${1494 + i * 12} 0 v320`, i % 2 ? shadow : gold, 7);
  const img = c.getImageData(0, 0, 1536, 320);
  for (let i = 0; i < img.data.length; i += 4) {
    const amt = 29 * (random() - 0.5) + (((i / 6144) | 0) % 3 === 0 ? -8 : 1);
    for (let j = 0; j < 3; j++) img.data[i + j] += amt;
  }
  c.putImageData(img, 0, 0);
  const map = new T.CanvasTexture(cloth);
  map.anisotropy = 8;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function pennant(scene: T.Scene, k: Kit) {
  const { dk, metal, post, honey } = k;
  const gold = m(0xffc16a);
  const pole = group(scene, -1.82, 7.32, -1.71);
  post(pole, 0, -1.18, 0, 0.1, 3.42, 0.11, honey);
  for (const y of [-0.49, -0.385, 0.39, 0.5]) {
    cyl(pole, dk, 0, y, 0, 0.086, 0.086, 0.07);
    cyl(pole, gold, 0, y + 0.01, 0, 0.092, 0.092, 0.037);
  }
  cyl(pole, metal, 0, 0.62, 0, 0.057, 0.113, 0.186);
  cyl(pole, gold, 0, 0.695, 0, 0.13, 0.056, 0.11, 8);
  cyl(pole, gold, 0, 0.866, 0, 0.011, 0.13, 0.24, 8);
  cyl(pole, dk, 0, 0.744, 0, 0.14, 0.14, 0.02, 8);
  const n = 76,
    b = 16;
  const cloth = new T.PlaneGeometry(3.89, 0.81, n, b),
    p = cloth.attributes.position,
    uv = cloth.attributes.uv;
  const material = m(0xfff8eb, { map: brocade(), side: T.DoubleSide });
  const banner = obj(pole, cloth, material);
  banner.frustumCulled = false;
  // Integrate the changing tangent along the cloth so the ripples travel
  // from hoist to tips with very little change in the length of the hem.
  const nodes = Array.from({ length: 128 }, () => new T.Vector3());
  const animate = (t: number) => {
    let x = -0.047,
      y = 0,
      z = 0;
    const gust = Math.sin(t * 1.41 + 0.51 * Math.sin(t * 0.87));
    for (let i = 0; i < nodes.length; i++) {
      const u = i / (nodes.length - 1),
        strength = 0.52 + 0.48 * u;
      const a =
        strength *
        (0.66 * Math.sin(u * 10.7 - t * 4.43) +
          0.295 * Math.sin(u * 18 - t * 6.3 + 0.3) +
          gust * 0.23);
      const b =
        -0.105 +
        0.04 * gust +
        strength * (0.37 * Math.cos(u * 7.54 - t * 3.33) + 0.16 * Math.cos(u * 13.2 - t * 4.94));
      const ds = 3.98 / 127;
      x -= ds * Math.cos(a) * Math.cos(b);
      z += ds * Math.sin(a);
      y += ds * Math.cos(a) * Math.sin(b);
      nodes[i].set(x, y, z);
    }
    for (let j = 0; j < p.count; j++) {
      const v = uv.getY(j) - 0.5,
        r = 1 - uv.getX(j),
        s = r - 0.192 * step(0.5, 1, r) * (1 - Math.abs(v) * 2);
      const key = s * 127,
        i = Math.min(126, Math.floor(key)),
        d = key - i;
      const point = nodes[i],
        next = nodes[i + 1];
      const h = 0.805 * v * (1 - 0.2 * s);
      const fold = s * Math.sin(8 * s - 3.05 * t + v) * 0.38;
      const bias = Math.sin(PI * s) * Math.sin((v + 0.27) * 8 - 4 * s + Math.sin(t)) * 0.061;
      p.setXYZ(
        j,
        point.x + (next.x - point.x) * d + 0.115 * h * Math.sin(10 * s - t * 3) * s,
        point.y +
          (next.y - point.y) * d +
          h * Math.cos(fold) +
          0.035 * s * Math.sin(20 * s - t * 6 + 3 * v),
        point.z + (next.z - point.z) * d + h * Math.sin(fold) + bias,
      );
    }
    p.needsUpdate = true;
    cloth.computeVertexNormals();
  };
  return Object.assign(animate, { mesh: banner });
}
