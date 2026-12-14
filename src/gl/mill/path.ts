import * as T from "three";
import { blend, group, obj, PI, panel, plain, step, V } from "@/gl/mill/craft";
import type { Textures } from "@/gl/types";

// Registration points are the midpoint at ground level in each painted cel.
const walking = [
  [223, 449],
  [633, 447],
  [1037, 448],
  [1437, 447],
  [219, 922],
  [628, 922],
  [1040, 924],
  [1440, 923],
];
const poses = [
  [199, 484],
  [577, 484],
  [965, 484],
  [1366, 484],
  [201, 997],
  [579, 997],
  [958, 997],
  [1342, 997],
];
// Read the wheel, take a measurement, check the drawing twice, greet a visitor.
const beats = [
  [0, 0],
  [0.16, 1],
  [0.48, 2],
  [1.52, 3],
  [3.21, 2],
  [3.6, 4],
  [4.15, 5],
  [5.56, 6],
  [6.33, 5],
  [7.91, 4],
  [8.78, 1],
  [9.09, 7],
  [10.33, 1],
  [10.83, 2],
];
const cycle = 18.66;
const pauseAt = 3.06;
const returnAt = pauseAt + 11.48;
const stop = 6.63;

export function path(scene: T.Scene, tex: Textures) {
  const actor = group(scene);
  const paint = plain(0xffffff, { map: tex.stroll, alphaTest: 0.47, side: T.DoubleSide });
  const sprite = panel(actor, paint, 0, 0.89, 0, 1, 1);
  const shadow = plain(0x17223d, { transparent: true, opacity: 0.36, depthWrite: false });
  const feet = obj(actor, new T.CircleGeometry(1, 24), shadow, 0, 0.006, -0.045);
  feet.rotation.x = -PI / 2;
  feet.castShadow = feet.receiveShadow = false;
  const toe = obj(
    actor,
    feet.geometry,
    plain(0x201728, { transparent: true, opacity: 0.29, depthWrite: false }),
    0,
    0.007,
    0,
  );
  toe.rotation.x = -PI / 2;
  toe.castShadow = toe.receiveShadow = false;
  const marker = V();
  let wave = -10,
    last = -1,
    held = 0,
    lastTime = 0;
  function change(frame: number) {
    if (frame === last) return;
    last = frame;
    const still = frame >= 8;
    const sheet = still ? tex.study : tex.stroll;
    const [x, y] = still ? poses[frame - 8] : walking[frame];
    const u = sprite.geometry.attributes.uv;
    const l = still ? x - (frame === 11 ? 189 : 169) : x - 188;
    const r = still ? x + 153 : x + 188;
    const h = still ? 482 : 449;
    const a = still ? 1.805 / 473 : 1.798 / 439;
    const { width, height } = sheet.image;
    paint.map = sheet;
    for (let i = 0; i < 4; i++)
      u.setXY(i, (i % 2 === 0 ? l : r) / width, 1 - (y + (i < 2 ? -h : 12)) / height);
    u.needsUpdate = true;
    sprite.scale.set((r - l) * a, (h + 12) * a, 1);
    sprite.position.set(((r + l) / 2 - x) * a, ((h - 12) * a) / 2, 0);
  }
  function update(time: number, camera: T.PerspectiveCamera) {
    // Holding a greeting delays the route itself, so the walk resumes on
    // precisely the foot where it left off, even after several taps.
    const greeting = time - wave;
    if (greeting < 1.64) held += Math.max(0, time - lastTime);
    lastTime = time;
    const t = (time - held) % cycle;
    const walk = t < pauseAt || t > returnAt;
    const out = t < pauseAt;
    const along = walk ? (out ? t : pauseAt - (t - returnAt)) : pauseAt;
    const distance = Math.min(pauseAt, Math.max(0, along));
    const s = 1 - (1 - distance / pauseAt) ** 1.125;
    const x = blend(3.115, stop, s) - 0.79 * (1 - step(0, 0.57, distance));
    const z = blend(-1.355, 1.62, step(0.015, 0.77, s));
    const inside = step(0.18, -0.68, z);
    const still = !walk || greeting < 1.64;
    const beat = t - pauseAt;
    let key = 0;
    for (const [start, cel] of beats) if (beat >= start) key = cel;
    if (greeting < 1.64) key = 7;
    actor.position.set(x, 1.103 + 0.021 * step(0.32, 0.2, Math.abs(z)), z);
    actor.visible = along > 0;
    paint.color.setRGB(1 - 0.69 * inside, 1 - 0.65 * inside, 1 - 0.49 * inside);
    const foot = Math.floor(distance * 8.7);
    change(still ? key + 8 : (out ? foot : 25 - foot + 32) % 8);
    actor.scale.x = still || out ? 1 : -1;
    sprite.rotation.y =
      Math.atan2(camera.position.x - x, camera.position.z - z) * actor.scale.x * 0.76;
    sprite.rotation.z = 0;
    // A subtle weight shift and a lifted breath on the held observations.
    if (still) {
      const scale = 1 + 0.0049 * Math.sin(time * 2.78) + 0.0013 * Math.sin(time * 5.23);
      sprite.scale.y = ((1.805 * 494) / 473) * scale;
      sprite.position.y = ((1.805 * 235) / 473) * scale;
      sprite.rotation.z = key === 7 ? 0.018 * Math.sin(9 * time) : 0.004 * Math.sin(time * 2.75);
    }
    feet.scale.set(still ? 0.38 : 0.46, 0.139, 1);
    toe.scale.set(still ? 0.295 : 0.329, 0.069, 1);
    shadow.opacity = 0.26 - 0.16 * inside;
    marker.set(x, 2.04, z).project(camera);
    return Math.max(step(0.0, 0.94, t) * (1 - step(returnAt + 1.85, cycle - 0.18, t)), 0.16);
  }
  function hit(x: number, y: number, camera: T.PerspectiveCamera) {
    if (!actor.visible || actor.position.z < 0.24) return false;
    const unit =
      1 / (camera.position.distanceTo(actor.position) * Math.tan((camera.fov * PI) / 360));
    return (
      Math.abs(x - marker.x) * camera.aspect <= unit * 0.56 && Math.abs(y - marker.y) <= unit * 1.04
    );
  }
  function greet(x: number, y: number, camera: T.PerspectiveCamera, time: number) {
    if (!hit(x, y, camera)) return false;
    wave = time;
    return true;
  }
  return { update, greet, hit };
}
