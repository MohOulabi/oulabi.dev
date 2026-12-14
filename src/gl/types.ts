import type { IUniform, Texture } from "three";
export type Textures = Record<string, Texture<HTMLImageElement>>;
export type Uniforms = Record<string, IUniform<unknown>>;
export type Kit = ReturnType<typeof import("./mill/craft").makeKit>;
export type Plan = ReturnType<typeof import("@/lib/itinerary").plan>;
export type Survey = ReturnType<typeof import("./valley/meadow").survey>;
export type Cue = (kind: string) => void;
