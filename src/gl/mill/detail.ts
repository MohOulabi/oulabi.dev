import * as T from "three";
import { crop, group, obj, plain, rand, tau } from "@/gl/mill/craft";
import type { Textures } from "@/gl/types";

// Follow the departure of the individual paddles. A droplet first has the
// paddle velocity, then follows a short ballistic arc under gravity.
export function spray(scene: T.Scene) {
  const N = 780,
    geo = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(N * 3), 3);
  geo.setAttribute("position", pos);
  const sizes = new T.BufferAttribute(new Float32Array(N), 1);
  geo.setAttribute("size", sizes);
  const parts = Array.from({ length: N }, (_, _i) => [
    rand(),
    rand(),
    rand(),
    rand(),
    rand(),
    rand(),
  ]);
  const mat = new T.ShaderMaterial({
    uniforms: { px: { value: 1 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float size;varying float strength;uniform float px;void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);strength=clamp(size*28.,.0,1.);
 gl_Position=projectionMatrix*p;gl_PointSize=clamp(px*size/(-p.z),.6,9.);}`,
    fragmentShader: `varying float strength;void main(){
   vec2 v=gl_PointCoord*2.-1.;float d=dot(v,v);
   if(d>1.)discard;
   gl_FragColor=vec4(.82,.985,1.,(.95-.44*d)*strength);
 }`,
  });
  const points = new T.Points(geo, mat);
  scene.add(points);
  points.frustumCulled = false;
  points.renderOrder = 2;
  // Thin sheets of water shed from the outer lips of the wooden buckets.
  const count = 35,
    cuts = 8,
    rg = new T.BufferGeometry();
  const xyz = new T.BufferAttribute(new Float32Array(count * (cuts + 1) * 2 * 3), 3);
  rg.setAttribute("position", xyz);
  const idx = [];
  for (let j = 0; j < count; j++)
    for (let i = 0; i < cuts; i++) {
      const a = 2 * (j * (cuts + 1) + i);
      idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  rg.setIndex(idx);
  const ribbon = obj(
    scene,
    rg,
    plain(0xa7ebfb, { side: T.DoubleSide, transparent: true, opacity: 0.68, depthWrite: false }),
  );
  ribbon.frustumCulled = ribbon.castShadow = ribbon.receiveShadow = false;
  ribbon.renderOrder = 1;
  const { sin, cos } = Math;
  return (t: number, theta: number, height: number) => {
    mat.uniforms.px.value = height * 1.5;
    const pitch = tau / 40,
      offset = (theta + tau * 0.75) % pitch;
    for (let i = 0; i < N; i++) {
      const [a, b, c, d, e, f] = parts[i];
      if (i < 390) {
        const k = i % 14,
          phi = offset + pitch * (k + 2);
        const age = ((a + t * (0.84 + 0.53 * e)) % 1) * 0.76;
        const angle = phi - age * 0.305;
        const rad = 3.12 + 0.12 * f;
        const x = rad * sin(angle) + age * (0.93 * cos(angle) + 0.06 * b);
        const y = 2.96 - rad * cos(angle) + age * (0.93 * sin(angle) - 0.59 * c) - 5.41 * age * age;
        const z = 0.568 + (i % 3 === 0 ? 0.94 + 0.21 * age : b * 1.93 - 0.965);
        pos.setXYZ(i, x - 2.87, y, z);
        sizes.setX(i, phi > 2.24 || d > 1.39 - 0.48 * angle ? 0.0 : 0.014 + 0.032 * e);
      } else {
        const u = (t * (0.94 + e * 1.18) + d) % 1;
        const pulse = 0.65 + 0.35 * sin(40 * theta + 4 * b);
        const x = (a > 0.48 ? 1 : -1) * (0.67 + 0.82 * b + u * c * 0.75);
        const y = 0.03 + u * (1 - u) * pulse * (1.95 * e + 0.32);
        pos.setXYZ(i, x - 2.87, y, 1.59 - f * 2.27 + sin(24 * a) * u * 0.86);
        sizes.setX(i, 0.016 + 0.05 * c * (1 - u));
      }
    }
    for (let j = 0; j < count; j++) {
      const [a, b, c, d] = parts[j];
      const phi = offset + pitch * (Math.floor(j / 4) + 2);
      const max = 0.35 + 0.14 * sin(a * 17 + 5 * t);
      const width = (0.06 + 0.16 * d) * Math.max(0, 1.1 - 0.68 * phi);
      for (let i = 0; i <= cuts; i++) {
        const s = i / cuts,
          h = s * max,
          ang = phi - 0.305 * h;
        const x = 3.165 * sin(ang) + 0.98 * h * cos(ang) + 0.015 * sin(34 * s + 24 * a + 9 * t) * s;
        const y =
          2.96 - 3.165 * cos(ang) + 0.98 * h * sin(ang) - h * (0.31 + 0.22 * b) - 6.75 * h * h;
        const z = j % 4 === 0 ? 1.51 : 0.568 + 0.87 * (a * 2 - 1);
        const w = width * (1 - s * 0.995) * (0.53 + 0.25 * sin(c * 34 + t * 13 + i));
        const k = 2 * (j * (cuts + 1) + i);
        xyz.setXYZ(k, x - 2.87 - w * 0.53, y, z - w);
        xyz.setXYZ(k + 1, x - 2.87 + w * 0.53, y, z + w);
      }
    }
    xyz.needsUpdate = pos.needsUpdate = sizes.needsUpdate = true;
  };
}
export function foreground(scene: T.Scene, tex: Textures) {
  const world = group(scene);
  const items: {
    x: number;
    y: number;
    s: number;
    z: number;
    tip: number;
    o: T.Mesh;
    a: T.Group;
    j: number;
  }[] = [];
  const fabric = plain(0xffffff, { map: tex.garden, side: T.DoubleSide, alphaTest: 0.47 });
  const under = plain(0x7d8bb0, { map: tex.garden, side: T.DoubleSide, alphaTest: 0.47 });
  function patch(
    j: number,
    x: number,
    y: number,
    f: number,
    z: number,
    tip: number,
    shadow = false,
    flip = false,
  ) {
    const a = group(world);
    const geo = crop(
      new T.PlaneGeometry(1, 1),
      (j % 2) * 0.5 + 0.003,
      Math.floor(j / 2) * 0.5 + 0.004,
      0.494,
      0.48,
    );
    const o = obj(a, geo, shadow ? under : fabric);
    if (flip) o.scale.x = -1;
    o.castShadow = o.receiveShadow = false;
    items.push({ x, y, s: f, z, tip, o, a, j });
  }
  patch(0, 0.066, 1.04, 0.68, 0.546, -0.07, true);
  patch(0, 0.235, 1.157, 0.548, 0.471, 0.16, false);
  patch(0, -0.014, 1.04, 0.74, 0.493, -0.16, false);
  patch(2, 0.991, 0.0, 0.357, 0.59, 0.17, true);
  patch(1, 0.895, -0.032, 0.37, 0.49, 0.013, false);
  patch(1, 1.03, 0.094, 0.315, 0.461, -0.19, false, true);
  patch(2, 0.99, -0.09, 0.35, 0.44, 0.1, true, true);
  patch(2, 0.006, -0.092, Math.LOG10E, 0.43, -0.13, true);
  patch(1, -0.006, -0.01, 0.301, 0.52, 0.13, true);
  function frame(cam: T.PerspectiveCamera, look: T.Vector3) {
    const dist = cam.position.distanceTo(look);
    for (const { x, y, s, z, a, tip } of items) {
      const d = z * dist;
      const unit = d * 2 * Math.tan((cam.fov * Math.PI) / 360);
      const size = unit * s * Math.min(1.12, cam.aspect * 0.91);
      a.position
        .set((x - 0.5) * unit * cam.aspect, (y - 0.5) * unit, -d)
        .applyMatrix4(cam.matrixWorld);
      a.scale.setScalar(size);
      a.quaternion.copy(cam.quaternion);
      a.rotateZ(tip);
    }
  }
  return {
    frame,
    update(t: number, k: number) {
      world.visible = k < 1.2;
      for (const { j, o, x } of items) {
        o.rotation.z = Math.sin(t * (j === 0 ? 0.76 : 1.38) + x * 6) * (j === 0 ? 0.009 : 0.035);
      }
    },
  };
}
