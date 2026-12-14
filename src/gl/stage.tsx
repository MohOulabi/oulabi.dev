"use client";

import { createRoot, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { mountExperience } from "@/bridges/experience";
import type { StoryControls } from "@/bridges/workshop";

type StageProps = Pick<StoryControls, "showPanel">;

function fallback(error: unknown) {
  document.body.classList.add("fallback");
  console.error("Could not load the watermill", error);
}

function Director({ showPanel }: StageProps) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const draw = useRef<((time: number) => void) | null>(null);
  // A positive priority keeps Fiber from clearing the final paper pass.
  useFrame(() => draw.current?.(performance.now()), 1);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function start() {
      await document.fonts.ready;
      if (signal.aborted) return;
      const render = await mountExperience(gl, { signal, showPanel }, invalidate);
      if (!signal.aborted && render) {
        draw.current = render;
        invalidate();
      }
    }
    start().catch((error) => {
      if (!signal.aborted) {
        controller.abort();
        fallback(error);
      }
    });
    return () => {
      draw.current = null;
      controller.abort();
    };
  }, [gl, invalidate, showPanel]);
  return null;
}

export default function Stage({ showPanel }: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const options = {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    } as const;
    if (!node.getContext("webgl2", options)) {
      document.body.classList.add("fallback");
      return;
    }
    // Delay allocation until React has settled the mount in strict mode.
    let release: (() => void) | undefined;
    let disposed = false;
    const frame = requestAnimationFrame(async () => {
      try {
        const root = createRoot(node);
        release = () => root.unmount();
        await root.configure({ frameloop: "demand", flat: true, gl: options });
        if (!disposed) root.render(<Director showPanel={showPanel} />);
      } catch (error) {
        if (!disposed) fallback(error);
      }
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      release?.();
    };
  }, [showPanel]);
  return <canvas ref={canvas} aria-label="Illustrated watermill and sketchbook" />;
}
