import * as T from "three";

// One survey unit = one pixel of the original painted valley. A little
// orthographic stage shares the real mechanism's meshes and the flag's
// live cloth vertices. No second simulation, no rotating the painted wheel.
export function millView(gl: T.WebGLRenderer, rotor: T.Group, silk: T.Object3D) {
  const stage = new T.Scene();
  const camera = new T.OrthographicCamera(190, 470, -490, -900, 0.1, 1500);
  camera.position.z = 730;
  const target = new T.WebGLRenderTarget(560, 820, { samples: 2 });
  const mechanism = rotor.clone();
  const cradle = new T.Group();
  cradle.add(mechanism);
  stage.add(cradle);
  mechanism.position.set(0, 0, 0);
  cradle.position.set(327, -742, 0);

  // The face of the wheel looks left, towards the near bank.
  cradle.rotation.order = "XYZ";
  cradle.rotation.set(0.466, -1.085, 0);
  cradle.scale.setScalar(34.45);
  // The long end of the drive shaft is inside the building.
  mechanism.children[3].scale.z = 0.6;
  const cloth = silk.clone();
  cloth.position.set(424, -578, 65);
  cloth.scale.set(46, 31, 39);
  cloth.rotation.set(0.38, 0.32, 0.18);
  stage.add(cloth);
  const sun = new T.DirectionalLight(0xfff1d3, 2.23);
  sun.position.set(145, 150, 235);
  stage.add(sun, new T.HemisphereLight(0xfff0d7, 0x97a2cc, 1.72));
  let last = -1;
  return {
    scene: stage,
    target,
    texture: target.texture,
    render(time: number) {
      if (time === last) return;
      last = time;
      // Water spills from the upper paddles on the mill side.
      mechanism.rotation.z = -time * 0.437;
      gl.setRenderTarget(target);
      gl.setClearColor(0, 0);
      gl.render(stage, camera);
    },
  };
}
