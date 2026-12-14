import * as T from "three";

/** Several passes reuse the wheel's geometry and textures. Release each just once. */
export function disposeScenes(scenes: T.Scene[], images: T.Texture[]) {
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  const textures = new Set(images);
  for (const scene of scenes) {
    scene.traverse((node) => {
      if (node instanceof T.Light) node.dispose();
      if (!(node instanceof T.Mesh || node instanceof T.Line || node instanceof T.Points)) return;
      geometries.add(node.geometry);
      for (const material of [node.material].flat()) materials.add(material);
    });
  }
  for (const material of materials) {
    if ("map" in material && material.map instanceof T.Texture) textures.add(material.map);
    if (material instanceof T.ShaderMaterial) {
      for (const { value } of Object.values(material.uniforms)) {
        if (value instanceof T.Texture && !value.isRenderTargetTexture) textures.add(value);
      }
    }
    material.dispose();
  }
  for (const geometry of geometries) geometry.dispose();
  for (const texture of textures) texture.dispose();
}
