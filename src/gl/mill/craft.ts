import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { roof } from "@/gl/mill/tiles";
import type { Kit, Textures } from "@/gl/types";

export const { cos, sin, PI } = Math,
  tau = PI * 2;
export const V = (...a: number[]) => new T.Vector3(...a);
export const blend = (a: number, b: number, t: number) => a + (b - a) * t;
export const step = (a: number, b: number, x: number) => {
  const t = T.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
let seed = 11212;
export const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
export const place = <O extends T.Object3D>(parent: T.Object3D, o: O, x = 0, y = 0, z = 0) => {
  parent.add(o);
  o.position.set(x, y, z);
  return o;
};
export const group = (parent: T.Object3D, ...p: number[]) => place(parent, new T.Group(), ...p);
export function obj<M extends T.Material>(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  mat: M,
  ...p: number[]
) {
  const o = place(parent, new T.Mesh(geo, mat), ...p);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export const box = (
  par: T.Object3D,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => obj(par, new T.BoxGeometry(w, h, d), mat, x, y, z);
export const cyl = (
  par: T.Object3D,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  h: number,
  n = 16,
) => obj(par, new T.CylinderGeometry(a, b, h, n), mat, x, y, z);
export const axle = (
  par: T.Object3D,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  len: number,
  n = 24,
) => {
  const o = cyl(par, mat, x, y, z, r, r, len, n);
  o.rotation.x = PI / 2;
  return o;
};
export const panel = (
  par: T.Object3D,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) => obj(par, new T.PlaneGeometry(w, h), mat, x, y, z);
export const plain = (color: T.ColorRepresentation, options: T.MeshBasicMaterialParameters = {}) =>
  new T.MeshBasicMaterial({ color, ...options });
export const m = (color: T.ColorRepresentation, options: T.MeshLambertMaterialParameters = {}) =>
  new T.MeshLambertMaterial({ color, ...options });
export function crop(g: T.BufferGeometry, x: number, y: number, w: number, h: number) {
  const uv = g.attributes.uv;
  for (let j = 0; j < uv.count; j++) uv.setXY(j, x + uv.getX(j) * w, 1 - y - h + uv.getY(j) * h);
  return g;
}
export function consolidate(parent: T.Object3D) {
  parent.updateWorldMatrix(true, true);
  const groups = new Map(),
    inv = parent.matrixWorld.clone().invert();
  parent.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const mat = o.material;
    if (!groups.has(mat)) groups.set(mat, []);
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    groups.get(mat).push(geo);
  });
  parent.clear();
  for (const [mat, geos] of groups) {
    const g = mergeGeometries(geos);
    obj(parent, g, mat);
    for (const old of geos) old.dispose();
  }
}
export function makeKit(tex: Textures) {
  const wood = m(0xe0bea5, { map: tex.materials }),
    honey = m(0xfff6ce, { map: tex.materials }),
    oak = m(0xbad2f5, { map: tex.materials });
  const cream = m(0xffffff, { map: tex.materials }),
    mid = m(0xc1cde1, { map: tex.materials }),
    tile = m(0xc6e2ff, { map: tex.materials });
  const dk = m(0x291e29),
    metal = m(0x475062),
    bolt = m(0xb9a476),
    blue = m(0x073052),
    edge = m(0x945732);
  const woodcut = (g: T.BufferGeometry) =>
    crop(g, 0.01, 0.505 + rand() * 0.41, 0.37 + rand() * 0.1, 0.047 + rand() * 0.028);
  const beam = (
    par: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col = wood,
  ) => obj(par, woodcut(new T.BoxGeometry(w, h, d)), col, x, y, z);
  const post = (
    par: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col = wood,
  ) => {
    const o = beam(par, x, y, z, h, w, d, col);
    o.rotation.z = PI / 2;
    return o;
  };
  const slab = (
    par: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col = cream,
  ) => {
    const a = Math.min(w * 0.073, 0.477),
      b = Math.min(h * 0.079, 0.476);
    return obj(
      par,
      crop(
        new T.BoxGeometry(w, h, d),
        0.008 + rand() * (0.481 - a),
        0.009 + rand() * (0.48 - b),
        a,
        b,
      ),
      col,
      x,
      y,
      z,
    );
  };
  const brick = (
    par: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col = cream,
  ) => {
    const o = obj(
      par,
      crop(
        new T.BoxGeometry(w, h, d),
        rand() * 0.35,
        0.006 + 0.0515 * Math.floor(rand() * 9),
        0.105,
        0.042,
      ),
      col,
      x,
      y,
      z,
    );
    o.rotation.z = (rand() - 0.5) * 0.036;
    return o;
  };
  const pavement = (p: T.Object3D, x: number, y: number, z: number, w: number, d: number) => {
    const o = obj(p, crop(new T.PlaneGeometry(w, d), 0.506, 0.508, 0.478, 0.48), cream, x, y, z);
    o.rotation.x = -PI / 2;
    return o;
  };
  return {
    tex,
    wood,
    honey,
    oak,
    cream,
    mid,
    tile,
    dk,
    metal,
    bolt,
    blue,
    edge,
    beam,
    post,
    slab,
    brick,
    pavement,
  };
}
export function building(scene: T.Scene, k: Kit) {
  const { tex, wood, honey, oak, cream, mid, dk, bolt, beam, post, slab, brick, pavement } = k;
  const house = group(scene);
  // Ground, wheel channel and run of dressed stone along the stream
  slab(house, 4.95, 0.33, -2.33, 9.4, 1.5, 9.42, mid);
  slab(house, -3, 0.3, -3.6, 6.75, 1.36, 4.2, mid);
  for (let i = 0; i < 6; i++) slab(house, 12.4 + 5.5 * i, 0.235, -2.7, 5.5, 1.65, 10.14, mid);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 31; j++) {
      brick(
        house,
        0.716 + (i % 2 ? 0.38 : 0) + j * 0.945,
        i * 0.34 + 0.079,
        2.35,
        0.944,
        0.342,
        0.4 + 0.1 * rand(),
        i ? cream : mid,
      );
      if (!i) brick(house, 0.71 + j * 0.945, 1.0, 2.38, 0.94, 0.182, 0.64);
    }
  for (let i = 0; i < 8; i++) pavement(house, 2.1 + 3.68 * i, 1.093, 0.89, 3.68, 3.66);
  for (let i = 0; i < 7; i++) {
    const x = 9.45 + i * 3.14;
    slab(house, x, 1.36, -0.8, 3.14, 0.6, 0.65);
    brick(house, x - 1.39, 1.78, -0.8, 0.46, 0.34, 0.82);
  }
  // Four coursed walls, gables and a return to the axle
  slab(house, 4.2, 3.59, -4.56, 7.5, 5, 1.12);
  slab(house, -2.44, 3.17, -2.95, 5.85, 4.32, 2.64, mid);
  const facing = plain(0xffffff, { map: tex.mill });

  // Project the original window bays in front of the return walls.
  const screen = (x: number, y: number, w: number, h: number, depth: number) => {
    const ox = 0.45 + (x + w / 2) * 7.5,
      oy = 6.09 - (y + h / 2) * 5;
    box(house, dk, ox, oy, 0.1 + depth * 0.5, w * 7.5, h * 5, depth);
    obj(
      house,
      crop(new T.PlaneGeometry(w * 7.5, h * 5), x, y, w, h),
      facing,
      ox,
      oy,
      0.105 + depth,
    );
    beam(house, ox, oy - h * 2.5, 0.115 + depth * 0.5, w * 7.5 + 0.1, 0.085, depth + 0.15, honey);
  };
  screen(0.477, 0.029, 0.216, 0.306, 0.27);
  screen(0.714, 0.028, 0.201, 0.306, 0.27);
  for (const x of [4.3, 5.38, 6.1, 7.15])
    beam(house, x, 4.31, 0.219, 0.63, 0.118, 0.119, honey).rotation.z = -0.959;
  // Deep eaves and cedar-rafter tails on a double pitched glazed roof
  roof(house, k, 4.2, 5.99, -2.54, 8.5, 6.68, 1.85, true);
  roof(house, k, -2.57, 5.23, -2.97, 6.19, 3.34, 0.96, false);
  slab(house, 5.83, 7.63, -3.2, 0.61, 1.74, 0.76);
  brick(house, 5.83, 8.53, -3.2, 0.83, 0.18, 0.89);
  box(house, dk, 5.83, 8.68, -3.2, 0.54, 0.19, 0.61);
  brick(house, 5.83, 8.83, -3.2, 0.78, 0.12, 0.78);
  for (let i = 0; i < 5; i++)
    beam(house, -2.48, 4.2 - i * 0.68, -1.574, 5.7, 0.136, 0.19, i % 2 ? oak : wood);
  // masonry buttress with progressively smaller stones surrounding the hub
  for (let i = 0; i < 9; i++) {
    const w = 1.275 - i * 0.058;
    brick(house, -2.87, 0.095 + 0.324 * i, 2.18, w, 0.328, 0.91, i < 2 ? mid : cream);
  }
  brick(house, -2.87, 2.94, 2.18, 1.03, 0.36, 1.04);
  for (const a of [-1, 1]) brick(house, -2.87 + a * 0.426, 3.21, 2.18, 0.21, 0.39, 0.91);
  obj(
    house,
    crop(new T.BoxGeometry(1.198, 0.176, 1.03), 0.04, 0.16, 0.166, 0.081),
    m(0xffffff, { map: tex.carving }),
    -2.87,
    3.365,
    2.18,
  );
  for (const d of [-1, 1]) {
    box(house, dk, -2.87 + d * 0.48, 3.365, 2.18, 0.079, 0.19, 1.046);
    axle(house, bolt, -2.87 + d * 0.48, 3.366, 2.725, 0.026, 0.03, 8);
  }
  // Side steps towards the lower water landing
  for (let i = 0; i < 7; i++)
    slab(house, 6.67, 0.4 - i * 0.152, 2.89 + i * 0.344, 1.97, 1.27, 0.35);
  for (let i = 0; i < 5; i++) {
    brick(house, 5.64, 0.84 - i * 0.154, 2.92 + i * 0.39, 0.32, 0.81, 0.4);
    brick(house, 7.68, 0.84 - i * 0.154, 2.92 + i * 0.39, 0.32, 0.81, 0.4);
  }
  // Open pergola and cloth rail by the path
  for (let i = 0; i < 8; i++) {
    const px = 8.75 + i * 2.38;
    post(house, px, 2.48, -0.51, 0.136, 2.85, 0.15, honey);
    brick(house, px, 1.42, -0.51, 0.39, 0.65, 0.35);
    beam(house, px + 0.29, 3.53, -0.51, 0.83, 0.093, 0.13).rotation.z = 0.79;
    beam(house, px - 0.29, 3.53, -0.51, 0.83, 0.093, 0.13).rotation.z = -0.79;
    beam(house, px + 1.17, 3.9, -0.51, 2.51, 0.139, 0.21, honey);
  }
  // Far-bank terrace under the laurels, anchored to the mill foundation
  for (let n = 0; n < 4; n++) {
    slab(house, -6.25 - n * 1.28, 0.01, -3.52 - n * 0.21, 1.36, 0.98, 2.62, mid);
    for (let j = 0; j < 3; j++)
      brick(house, -6.4 - n * 1.28 + j * 0.48, 0.3, -2.2 - n * 0.21, 0.67, 0.38, 0.58);
  }
  consolidate(house);
  return house;
}
export function wheel(scene: T.Scene, k: Kit) {
  const { tex, dk } = k;
  const rotor = group(scene, -2.87, 2.96, 0.568);
  const front = group(rotor),
    rear = group(rotor),
    drum = group(rotor),
    shaft = group(rotor);
  const oak = m(0xfff7ed, { map: tex.carving }),
    wet = m(0xabb2c6, { map: tex.carving });
  const iron = m(0x343343),
    brass = m(0xe5a359),
    glint = m(0xffe6a0);
  const face = plain(0xfffdf6, { map: tex.carving });
  const metals = m(0xf7f5ff, { map: tex.carving });
  const pitch = tau / 40;
  function board(
    p: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    t = 0,
    shade = oak,
  ) {
    const span = Math.min(0.937, (0.057 * w) / h);
    return obj(
      p,
      crop(
        new T.BoxGeometry(w, h, d),
        0.007 + rand() * (0.98 - span),
        (t * 83 + 3) / 1024,
        span,
        0.079,
      ),
      shade,
      x,
      y,
      z,
    );
  }
  function disk(p: T.Object3D, x: number, y: number, z: number, r: number, i = 0) {
    const cx = i ? 1129 : 396,
      cy = 637,
      rx = i ? 263 : 301,
      ry = i ? 266 : 294;
    return obj(
      p,
      crop(
        new T.CircleGeometry(r, 48),
        (cx - rx) / 1536,
        (cy - ry) / 1024,
        (2 * rx) / 1536,
        (2 * ry) / 1024,
      ),
      face,
      x,
      y,
      z,
    );
  }
  function stud(p: T.Object3D, x: number, y: number, z: number, r: number) {
    axle(p, dk, x, y, z, r * 1.22, 0.025, 8);
    axle(p, brass, x, y, z + 0.012, r, 0.035, 8);
    axle(p, glint, x - r * 0.18, y + r * 0.205, z + 0.028, r * 0.55, 0.012, 7);
  }
  // Timber arcs and iron hoops use radial joinery. The grain runs along
  // the rim instead of the bounding boxes and aligns across each stave.
  function arc(
    p: T.Object3D,
    ang: number,
    span: number,
    lo: number,
    hi: number,
    z: number,
    dep: number,
    mat: T.Material,
    t = 0,
    n = 12,
  ) {
    const pos = [],
      uv = [],
      ind = [],
      width = Math.min(0.84, (0.06 * span * lo) / (hi - lo)),
      u0 = 0.03 + rand() * (0.93 - width);
    for (let j = 0; j <= n; j++) {
      const f = j / n,
        a = ang + span * (0.5 - f),
        x = cos(a),
        y = sin(a);
      for (let side = 0; side < 4; side++) {
        const r = side === 0 || side === 3 ? lo : hi;
        pos.push(x * r, y * r, z + (side < 2 ? 0.5 : -0.5) * dep);
        uv.push(u0 + f * width, 1 - ((t * 83 + 3) / 1024 + (r === lo ? 0.079 : 0)));
      }
      if (j < n) {
        for (let s = 0; s < 4; s++) {
          const a = 4 * j + s,
            b = 4 * j + ((s + 1) % 4);
          ind.push(a, a + 4, b, b, a + 4, b + 4);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(ind);
    const flat = geo.toNonIndexed();
    flat.computeVertexNormals();
    obj(p, flat, mat);
  }
  for (const s of [1, -1]) {
    const frame = s === 1 ? front : rear,
      z = s * 0.834;
    const plank = s === 1 ? oak : wet;
    arc(frame, 0, tau, 2.652, 3.103, z, 0.136, iron, 0, 96);
    arc(frame, 0, tau, 2.696, 2.721, z, 0.176, brass, 0, 96);
    arc(frame, 0, tau, 3.029, 3.051, z, 0.176, brass, 0, 96);
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16;
      arc(frame, a, tau / 16 - 0.004, 2.716, 3.04, z, 0.171, plank, [1, 2, 0, 2][i % 4]);
      const radial = group(frame);
      radial.rotation.z = a;
      const beamZ = s * 0.681;
      board(radial, 1.56, 0, beamZ, 2.67, 0.166, 0.157, i % 3 === 1 ? 2 : 0, plank);
      board(radial, 0.855, 0, s * 0.725, 0.74, 0.23, 0.172, 1, plank);
      for (const sign of [-1, 1]) {
        board(radial, 2.46, sign * 0.209, beamZ, 0.758, 0.096, 0.135, 1, plank).rotation.z =
          sign * 0.665;
      }
      // The metal shoe over the spoke end holds the mortise together.
      box(radial, iron, 2.675, 0, s * 0.79, 0.177, 0.193, 0.087);
      stud(radial, 2.615, 0, beamZ + 0.175, 0.038);
      stud(radial, 2.88, 0, z + 0.092, 0.043);
      const brace = group(frame);
      brace.rotation.z = a + PI / 16;
      board(brace, 1.913, 0, s * 0.754, 0.863, 0.123, 0.102, 1, plank).rotation.z = PI / 2;
      box(radial, iron, 1.95, 0, s * 0.802, 0.165, 0.192, 0.064).rotation.z = PI * 0.25;
      stud(radial, 1.95, 0, s * 0.802 + 0.047, 0.047);
      obj(
        brace,
        crop(new T.BoxGeometry(0.473, 0.127, 0.059), 0.559, 0.708, 0.023, 0.092),
        metals,
        2.877,
        0,
        z + 0.105,
      );
      for (const sh of [-0.144, 0.144]) stud(brace, 2.877 + sh, 0, z + 0.143, 0.034);
    }
    axle(frame, iron, 0, 0, s * 0.713, 0.782, 0.24, 32);
    axle(frame, brass, 0, 0, s * 0.844, 0.73, 0.086, 32);
    disk(frame, 0, 0, s * 0.844 + 0.046, 0.726);
  }
  for (let i = 0; i < 40; i++) {
    const paddle = group(drum);
    paddle.rotation.z = (i + 0.5) * pitch;
    board(paddle, 0, 2.953, 0, 1.904, 0.464, 0.112, i % 2 ? 1 : 3, oak).rotation.y = PI / 2;
    board(paddle, 0, 3.186, 0, 1.925, 0.048, 0.126, 2, wet).rotation.y = PI / 2;
    box(paddle, dk, 0, 3.216, 0, 0.118, 0.016, 1.926);
    board(paddle, 0, 2.699, 0, 1.708, 0.115, 0.453, i % 3 === 1 ? 0 : 1, wet).rotation.y = PI / 2;
    stud(paddle, 0, 3.146, 0.966, 0.027);
  }
  obj(
    shaft,
    crop(new T.CylinderGeometry(0.266, 0.266, 4.739, 16), 0.057, 0.17, 0.91, 0.067),
    oak,
    0,
    0,
    -0.26,
  ).rotation.x = PI * 0.5;
  for (const s of [-1, 1]) {
    axle(shaft, iron, 0, 0, s * 0.989, 0.356, 0.196);
    axle(shaft, brass, 0, 0, s * 1.079, 0.357, 0.039);
  }
  axle(shaft, iron, 0, 0, 2.11, 0.407, 0.209, 32);
  axle(shaft, brass, 0, 0, 2.211, 0.391, 0.031, 32);
  disk(shaft, 0, 0, 2.232, 0.382, 1);
  axle(shaft, iron, 0, 0, -2.45, 0.36, 0.18, 16);
  for (const part of rotor.children) {
    consolidate(part);
    for (const o of part.children) {
      if (!(o instanceof T.Mesh)) continue;
      const a = o.material;
      o.userData.finish =
        a === oak || a === wet
          ? "cedar"
          : a === brass || a === glint
            ? "brass"
            : a === face
              ? "carved"
              : "iron";
    }
  }
  return rotor;
}
