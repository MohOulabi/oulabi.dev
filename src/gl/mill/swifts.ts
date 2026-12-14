import * as T from "three";
import { group, obj, PI, plain } from "@/gl/mill/craft";

function shape(p: T.Object3D, mat: T.Material, arr: number[][]) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(arr.flat(), 3));
  return obj(p, g, mat);
}
export function swifts(scene: T.Scene) {
  const dark = plain(0x102440, { side: T.DoubleSide }),
    feather = plain(0x24416a, { side: T.DoubleSide });
  const throat = plain(0xed6437, { side: T.DoubleSide }),
    white = plain(0xffecc3, { side: T.DoubleSide });
  const birds: {
    root: T.Group;
    wings: { shoulder: T.Object3D; tip: T.Object3D; side: number }[];
  }[] = [];
  for (let i = 0; i < 9; i++) {
    const root = group(scene);
    const o = obj(root, new T.SphereGeometry(0.093, 10, 7), dark, 0.029, 0, 0);
    o.scale.set(2.15, 0.834, 0.945);
    const belly = obj(root, new T.SphereGeometry(0.078, 9, 7), white, 0.026, -0.036, 0);
    belly.scale.set(1.91, 0.645, 0.866);
    obj(root, new T.SphereGeometry(0.06, 8, 6), dark, 0.167, 0.027, 0);
    obj(root, new T.SphereGeometry(0.045, 8, 6), throat, 0.171, -0.013, 0);
    shape(root, dark, [
      [0.182, 0.053, 0],
      [0.29, 0.002, 0],
      [0.193, 0.002, 0],
    ]);
    const wings = [-1, 1].map((side) => {
      const shoulder = group(root, 0.044, 0.027, 0.038 * side);
      const tip = group(shoulder, 0.08, 0, 0.238 * side);
      shape(root, dark, [
        [-0.114, 0, 0.045 * side],
        [-0.474, 0.033, 0.15 * side],
        [-0.19, 0.012, 0],
        [-0.19, 0.012, 0],
        [-0.114, 0, 0.045 * side],
        [-0.06, 0, -0.023 * side],
      ]);
      shape(shoulder, dark, [
        [0.066, 0, 0],
        [0.134, 0, 0.238 * side],
        [-0.09, 0, 0.238 * side],
        [0.066, 0, 0],
        [-0.09, 0, 0.238 * side],
        [-0.143, 0, 0],
      ]);
      shape(tip, feather, [
        [0.054, 0, 0],
        [-0.048, 0, 0.207 * side],
        [-0.171, 0, 0],
      ]);
      shape(tip, dark, [
        [-0.171, 0, 0],
        [-0.048, 0, 0.207 * side],
        [-0.306, 0, 0.416 * side],
      ]);
      return { shoulder, tip, side };
    });
    root.scale.setScalar(i < 2 ? 1.2 - i * 0.09 : 0.48 + 0.14 * Math.sin(i * 2.7));
    root.traverse((o) => {
      o.castShadow = o.receiveShadow = false;
    });
    birds.push({ root, wings });
  }
  return (t: number) => {
    for (const [i, { root, wings }] of birds.entries()) {
      const near = i < 2;
      const distance = near ? 44 : 55;
      const time =
        (t * (near ? 0.056 : 0.029) +
          (near ? 0.558 + i * 0.055 : 0.193 + (i - 2) * 0.068 + 0.095 * Math.sin(i * 9.73))) %
        1;
      const phase = 2 * PI * time + i * 4.87;
      const x = distance * (2 * time - 1);
      const y = near
        ? 10.07 + i * 0.61 + Math.sin(phase * 2.15) * 1.28
        : 10.72 + 1.94 * Math.cos(phase * 1.2) + i * 0.23;
      const z = near
        ? -5.1 - 1.38 * i + 2.85 * Math.sin(phase)
        : -15.1 - 1.27 * i + 3.93 * Math.cos(phase);
      root.position.set(x, y, z);
      root.rotation.set(
        0.44 * Math.sin(phase * 2.3),
        0.21 * Math.sin(phase * 1.4),
        0.204 * Math.cos(phase * 2.15),
        "YZX",
      );
      const glide = 0.075 + 0.89 * (0.5 + 0.5 * Math.cos(t * 2.57 + i)) ** 1.34;
      const beat = 17.9 * t + i * 3.197;
      for (const { shoulder, tip, side } of wings) {
        shoulder.rotation.x = side * (-0.25 + glide * 0.917 * Math.sin(beat));
        tip.rotation.x = side * (0.11 + glide * 0.74 * Math.sin(beat - 1.27));
      }
    }
  };
}
