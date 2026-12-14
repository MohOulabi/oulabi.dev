import * as T from "three";
import { disposeScenes } from "@/gl/dispose";
import { blend, building, makeKit, PI, step, V, wheel } from "@/gl/mill/craft";
import { foreground, spray } from "@/gl/mill/detail";
import { entrance } from "@/gl/mill/entrance";
import { backdrop, banks } from "@/gl/mill/landscape";
import { life } from "@/gl/mill/living";
import { finish, river } from "@/gl/stream";
import type { Textures } from "@/gl/types";
import { wallSize } from "@/gl/workshop/workshop";

export function createWorld(gl: T.WebGLRenderer, tex: Textures) {
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.shadowMap.autoUpdate = false;

  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.24, 127);
  const look = V(),
    size = new T.Vector2();
  const sky = backdrop(scene, tex);
  const k = makeKit(tex);
  const sun = new T.DirectionalLight(0xfff6e6, 2.07);
  sun.position.set(-6, 11, 7);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -12,
    right: 12,
    bottom: -10,
    top: 12,
    near: 0.1,
    far: 37,
  });
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00012;
  sun.shadow.normalBias = 0.018;
  sun.shadow.intensity = 0.72;
  sun.shadow.radius = 2.2;
  scene.add(sun, new T.HemisphereLight(0xe5efff, 0xc8c9ed, 2.11));
  building(scene, k);
  const turn = entrance(scene, k);
  const rotor = wheel(scene, k),
    water = river(scene, tex, sky.layer),
    activity = life(scene, k),
    post = finish(gl, rotor, tex, activity.silk);
  const drops = spray(scene),
    border = foreground(scene, tex);
  banks(scene, tex);
  const center = V(4.705, 2.844, 0);
  let lastScene: number | null = null,
    orient = true;
  function resize(w: number, h: number, surfaceHeight: number) {
    const ratio = w / h;
    lastScene = null;
    orient = true;
    camera.aspect = ratio;
    camera.updateProjectionMatrix();
    // Keep the backing store at the large viewport size while mobile browser bars move.
    // The camera and hit tests still use the visible height.
    const dpr = Math.min(1.85, devicePixelRatio, 2020 / w, 1510 / surfaceHeight);
    if (size.x !== Math.floor(w * dpr) || size.y !== Math.floor(surfaceHeight * dpr)) {
      gl.setDrawingBufferSize(w, surfaceHeight, dpr);
      gl.getDrawingBufferSize(size);
      post.resize(size.x, size.y, w / surfaceHeight < 0.85 ? 0 : 2);
      water.resize(size.x, size.y);
    }
  }
  function draw({
    at,
    flight,
    w,
    h,
    close,
    px,
    py,
    clock,
  }: {
    at: number;
    flight: number;
    w: number;
    h: number;
    close: number;
    px: number;
    py: number;
    clock: number;
  }) {
    const outside = at >= 5.7;
    const p = outside ? 0 : step(0, 1, at),
      q = outside ? 0 : step(1, 2, at),
      ink = step(1.1, 1.98, at);
    const ratio = outside ? blend(wallSize(w / h).aspect, w / h, flight) : w / h;
    if (camera.aspect !== ratio) {
      camera.aspect = ratio;
      camera.updateProjectionMatrix();
      orient = true;
    }
    const slim = step(1.33, 0.65, ratio);
    const gap =
      blend(Math.max(18.2, 20.3 / ratio), Math.max(10.26, 8.91 / ratio), p) +
      q * Math.max(5.76, 8.98 / ratio);
    const view = blend(gap, Math.max(5.62, 6.6 / ratio), close);
    const length = view / 2 / Math.tan((camera.fov * PI) / 360);
    if (orient) {
      const ref = camera.clone(),
        zoom = Math.max(18.2, 20.3 / ratio) / 2 / Math.tan((camera.fov * PI) / 360);
      const origin = V(0.34, 4.47, 0);
      ref.position
        .copy(origin)
        .add(
          V(
            zoom * Math.cos(0.185) * Math.sin(0.322),
            zoom * Math.sin(0.185),
            zoom * Math.cos(0.185) * Math.cos(0.322),
          ),
        );
      ref.lookAt(origin);
      ref.updateMatrixWorld();
      border.frame(ref, origin);
      orient = false;
    }
    const pitch = blend(
      0.125 + 0.06 * (1 - p) - 0.048 * Math.sin(p * PI) + 0.56 * q + py * 0.012,
      0.066 + 0.043 * py,
      close,
    );
    const orbit = blend(0.322 - 0.63 * p + 0.71 * q + 0.065 * px, 0.022 + 0.163 * px, close);
    look.set(
      blend(0.34, -1.65 - 0.84 * slim, p) + 2.84 * q,
      blend(4.47, 3.41, p) + 0.05 * py - 0.6 * q,
      blend(0, 1, p) - 2 * q,
    );
    look.lerp(center, close);
    camera.position
      .copy(look)
      .add(
        V(
          length * Math.cos(pitch) * Math.sin(orbit),
          length * Math.sin(pitch),
          length * Math.cos(pitch) * Math.cos(orbit),
        ),
      );
    camera.lookAt(look);
    camera.updateMatrixWorld();
    // Make the distant ridge follow the camera yaw, more slowly than the
    // middle bank. Keep a little headroom even on a wide desktop window.
    const bh = Math.min(0.985, 1.726 / ratio) * (1 - 0.123 * p - 0.06 * q);
    const bw = (bh * ratio) / 1.777;
    const dx =
      (1 - bw) *
      (0.443 + slim * 0.218 - 0.064 * px + (0.33 - 0.164 * slim) * p - (0.31 - 0.148 * slim) * q);
    const dy = (1 - bh) * 0.834 + 0.012 * Math.sin(p * PI) - q * 0.418;
    sky.update(bw, bh, dx, dy, p, clock);
    rotor.rotation.z = clock * 0.305;
    drops(clock, rotor.rotation.z, size.y);
    border.update(clock, at);
    const openness = activity.update(clock, camera);
    turn(clock, openness);
    // Keep a faint impression of the building in the paper. Once the drawing
    // fills the view, the river and the mill need no further reflection passes.
    if (at < 2 || outside || lastScene === null || lastScene < 2 || lastScene >= 5.7) {
      gl.shadowMap.needsUpdate = true;
      water.show(gl, camera, look, clock, false);
      gl.setRenderTarget(post.target);
      gl.render(scene, camera);
      lastScene = at;
    }
    return ink;
  }
  return {
    activity,
    post,
    water,
    camera,
    look,
    draw,
    resize,
    dispose() {
      for (const target of [water.reflection, ...post.targets]) target.dispose();
      disposeScenes([scene, ...post.scenes], Object.values(tex));
    },
  };
}
