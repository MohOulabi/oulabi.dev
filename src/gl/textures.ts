import * as T from "three";
import type { Textures } from "@/gl/types";

const artwork = [
  "valley",
  "mill",
  "materials",
  "stroll",
  "maker",
  "garden",
  "tiles",
  "carving",
  "clouds",
  "bank",
  "study",
  "inside",
  "empty",
  "village",
  "cart",
  "walker",
  "rest",
  "cedar",
  "atelier",
  "nib",
  "folio",
  "Keepsakes",
  "Landmarks",
] as const;
export async function loadTextures(signal: AbortSignal, onProgress: (fraction: number) => void) {
  const tex: Textures = {},
    loader = new T.TextureLoader();
  let loaded = 0;
  await Promise.all(
    artwork.map(async (name) => {
      const a = await loader.loadAsync(`/art/${name}.webp`);
      if (signal.aborted) {
        a.dispose();
        return;
      }
      a.colorSpace = T.SRGBColorSpace;
      a.anisotropy = 4;
      tex[name] = a;
      onProgress(++loaded / artwork.length);
    }),
  );
  return tex;
}
