import * as T from "three";
import { blend, group, obj, step, tau, V } from "@/gl/mill/craft";

// A second pass through the same model allows the built wheel to separate
// into its two side frames, its axle and its paddles, in register with the mill.
export function drawing(rotor: T.Group) {
  const scene = new T.Scene(),
    model = group(scene),
    axis = group(model);
  const fine = new T.LineBasicMaterial({ color: 0x1d394b });
  const hair = new T.LineBasicMaterial({ color: 0x526379 });
  const lead = new T.LineDashedMaterial({ color: 0xa5422a, dashSize: 0.089, gapSize: 0.065 });
  const line = new T.LineBasicMaterial({ color: 0xb34e30 });
  const thin = new T.LineDashedMaterial({ color: 0x7c8987, dashSize: 0.076, gapSize: 0.046 });
  const light = new T.HemisphereLight(0xfffdf7, 0x607aac, 1.86);
  const sun = new T.DirectionalLight(0xffe4bd, 2.25);
  sun.position.set(2, 7, 5);
  scene.add(light, sun);
  const shade = (color: T.ColorRepresentation) =>
    new T.MeshLambertMaterial({
      color,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
  const washes: Record<string, T.MeshLambertMaterial> = {
    cedar: shade(0xfce9c3),
    iron: shade(0x7794a2),
    brass: shade(0xd97936),
    carved: shade(0xe6d6ab),
  };
  const inked = (tint: T.ColorRepresentation, intensity: number) => {
    const material = shade(tint);
    const source = rotor.children[0].children.find((o) => o.userData.finish === "cedar");
    if (source instanceof T.Mesh && source.material instanceof T.MeshLambertMaterial)
      material.map = source.material.map;
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
        vec3 pigment=texture2D(map,vMapUv).rgb;
        float value=sqrt(dot(pigment,vec3(.22,.68,.10)));
        diffuseColor.rgb*=mix(vec3(1.),.36+vec3(.81,.74,.6)*value,${intensity.toFixed(2)});
       `,
      );
    };
    material.customProgramCacheKey = () => String(intensity);
    return material;
  };
  washes.cedar = inked(0xd2e8ed, 0.73);
  washes.carved = inked(0xffcd72, 1);
  const painted = inked(0x81bad4, 0.87);
  washes.iron = shade(0x4e758c);
  washes.brass = shade(0xff984a);
  const parts = rotor.children.map((grouped, index) => {
    const part = group(axis);
    for (const o of grouped.children) {
      if (!(o instanceof T.Mesh)) continue;
      const name: string = o.userData.finish;
      const material = name === "cedar" && index === 2 ? painted : washes[name];
      obj(part, o.geometry, material);
      if (name === "cedar" || name === "carved" || (name === "iron" && index === 3)) {
        const g = new T.EdgesGeometry(o.geometry, 36);
        part.add(new T.LineSegments(g, index === 2 ? hair : fine));
      }
    }
    return part;
  });
  const paper = group(scene);
  function stroke(a: T.Vector3, b: T.Vector3, paint: T.LineBasicMaterial) {
    const line = new T.Line(new T.BufferGeometry().setFromPoints([a, b]), paint);
    line.computeLineDistances();
    paper.add(line);
  }
  for (const s of [1, -1]) {
    const z = 4.18 * s;
    for (const r of [3.27, 3.56, 1.93]) {
      const points = Array.from({ length: 193 }, (_, i) =>
        V(r * Math.cos((tau * i) / 192), r * Math.sin((tau * i) / 192), z),
      );
      const arc = new T.Line(
        new T.BufferGeometry().setFromPoints(points),
        r === 3.56 ? thin : r > 2 ? line : lead,
      );
      arc.computeLineDistances();
      paper.add(arc);
    }
    for (let j = 0; j < 80; j++) {
      const x = Math.cos((j * tau) / 80),
        y = Math.sin((j * tau) / 80),
        q = j % 5 === 0 ? 3.58 : 3.36;
      stroke(V(x * 3.27, y * 3.27, z), V(x * q, y * q, z), j % 5 === 0 ? line : hair);
    }
    stroke(V(-3.95, 0, z), V(3.95, 0, z), lead);
    stroke(V(0, -3.95, z), V(0, 3.95, z), lead);
  }
  for (let j = 0; j < 8; j++) {
    const x = 3.27 * Math.cos((j * tau) / 8),
      y = 3.27 * Math.sin((j * tau) / 8);
    stroke(V(x, y, -4.86), V(x, y, 4.86), thin);
  }
  stroke(V(0, 0, -5.5), V(0, 0, 5.5), line);
  // Batch all drafting strokes in local space. Each pair of vertices has
  // its own distance along the guide, preserving the dash pattern.
  for (const mat of [thin, line, hair, lead]) {
    const vertices = [],
      dist = [];
    for (const o of [...paper.children]) {
      if (!(o instanceof T.Line) || o.material !== mat) continue;
      const p = o.geometry.attributes.position,
        d = o.geometry.attributes.lineDistance;
      for (let i = 1; i < p.count; i++)
        for (let j = i - 1; j < i + 1; j++) {
          vertices.push(p.getX(j), p.getY(j), p.getZ(j));
          dist.push(d.getX(j));
        }
      paper.remove(o);
      o.geometry.dispose();
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute("lineDistance", new T.Float32BufferAttribute(dist, 1));
    paper.add(new T.LineSegments(geometry, mat));
  }
  const dest = V(),
    basis = new T.Quaternion(),
    tilt = new T.Quaternion();
  return {
    scene,
    update(
      at: number,
      cam: T.PerspectiveCamera,
      _clock: number,
      look: T.Vector3,
      mx: number,
      my: number,
      hub: { x: number; y: number; scale: number },
    ) {
      const t = step(1.493, 1.957, at),
        s = step(1.54, 1.99, at) * (1 - step(2.03, 2.31, at));
      const seat = step(2.045, 2.416, at);
      const w = cam.aspect,
        portrait = step(1.18, 0.78, w);
      const scale = 2 * cam.position.distanceTo(look) * Math.tan((cam.fov * Math.PI) / 360);
      const middle = step(0.54, 0.86, w) * step(1.2, 0.95, w);
      dest.set(
        -0.158 + 0.142 * portrait - 0.044 * middle,
        0.089 + 0.124 * portrait + 0.024 * middle,
        0,
      );
      dest.x = blend(dest.x, hub.x, seat);
      dest.y = blend(dest.y, hub.y, seat);
      dest.x *= scale * w;
      dest.y *= scale;
      dest.applyQuaternion(cam.quaternion).add(look);
      model.position.lerpVectors(rotor.position, dest, t);
      tilt.setFromEuler(
        new T.Euler(
          blend(-0.187 + my * 0.094, -0.285, seat),
          blend(-0.936 + 0.142 * mx, -0.859, seat) + 0.75 * Math.sin(seat * Math.PI),
          blend(-0.113, 0.406, seat),
          "ZXY",
        ),
      );
      basis.copy(cam.quaternion).multiply(tilt);
      model.quaternion.identity().slerp(basis, t);
      const fit =
        (0.766 - 0.067 * middle) *
        Math.min(0.078, (0.045 + 0.022 * portrait) * w) *
        (1 - 0.086 * step(0.463, 0.544, w) * portrait - 0.174 * middle);
      model.scale.setScalar(blend(1, scale * blend(fit, hub.scale * 29.4, seat), t));
      axis.rotation.z = rotor.rotation.z;
      parts[0].position.z = s * 3.34;
      parts[1].position.z = -s * 3.34;
      parts[3].scale.z = 1 + 1.34 * s;
      paper.visible = s > 0.32;
      paper.quaternion.copy(model.quaternion);
      paper.position.copy(model.position);
      paper.scale.copy(model.scale);
      paper.scale.z *= 0.22 + 0.78 * s;
    },
  };
}
