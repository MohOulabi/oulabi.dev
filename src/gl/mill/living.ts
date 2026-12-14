import * as T from "three";
import { crop, obj, plain, rand } from "@/gl/mill/craft";
import { path } from "@/gl/mill/path";
import { pennant } from "@/gl/mill/pennant";
import { swifts } from "@/gl/mill/swifts";
import type { Kit } from "@/gl/types";

export function life(scene: T.Scene, k: Kit) {
  const { tex } = k;
  const wind = pennant(scene, k);
  const atlases = [0, 1, 2, 3].map((_i) =>
    plain(0xffffff, { map: tex.garden, alphaTest: 0.54, side: T.DoubleSide }),
  );
  function flora(
    i: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    angle = 0,
    flip = false,
  ) {
    const g = crop(
      new T.PlaneGeometry(w, h),
      (i % 2) * 0.5 + 0.003,
      Math.floor(i / 2) * 0.5 + 0.006,
      0.492,
      0.49,
    );
    const a = obj(scene, g, atlases[i], x, y, z);
    if (flip) a.scale.x = -1;
    a.rotation.y = angle;
    a.castShadow = a.receiveShadow = false;
    return a;
  }
  for (let j = 0; j < 12; j++) {
    const _a = flora(2, 8.8 + j * 1.55, 2.33, -2.4, 3.36, 3.8, -0.2, j % 2 === 1);
  }
  for (let i = 0; i < 9; i++) {
    flora(3, 8.87 + i * 1.93, 3.65, 0.07, 2.24, 1.63 + rand(), 0.14, i % 2 === 1);
  }
  for (let j = 0; j < 3; j++) flora(2, -6.68 - j * 1.24, 1.29, -2.95, 3.1, 2.31, -0.3, j % 2 === 1);
  flora(3, 0.855, 5.3, 0.316, 1.454, 2.21, 0.21);
  flora(3, 7.8, 4.64, 0.37, 1.082, 2.46, -0.06, true);
  flora(2, 15.1, 2.27, 1.98, 3.1, 3.7, 0.03);
  for (let j = 0; j < 23; j++) {
    const x = rand() * 18 + 0.2;
    if (x > 3.5 && x < 8.7) continue;
    flora(
      j % 2 ? 1 : 2,
      x,
      1.34,
      2.18,
      1.026 + rand() * 0.74,
      0.83 + rand() * 0.48,
      0.14,
      j % 2 === 1,
    );
  }
  flora(2, 0.57, 1.45, 1.56, 2.33, 2.12, 0.27);
  flora(2, 8.27, 1.39, 0.55, 2.75, 2.6, 0.24);
  flora(3, -2.77, 2.23, 2.65, 0.999, 1.41, 0, true);
  const flight = swifts(scene);
  const maker = path(scene, tex);
  return {
    update(t: number, cam: T.PerspectiveCamera) {
      wind(t);
      flight(t);
      return maker.update(t, cam);
    },
    silk: wind.mesh,
    hit: maker.hit,
    greet: maker.greet,
  };
}
