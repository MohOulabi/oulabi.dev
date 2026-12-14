"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { WorkshopPanel } from "@/bridges/workshop";
import { Workshop } from "@/components/sections/workshop";

const Stage = dynamic(() => import("@/gl/stage"), { ssr: false });

function revealAnchor() {
  const target = document.getElementById(location.hash.slice(1));
  const section = target?.closest("details");
  if (section && target) {
    section.open = true;
    target.scrollIntoView({ block: "start", behavior: "instant" });
  }
}

export function Experience() {
  const [panel, showPanel] = useState<WorkshopPanel | null>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(location.search).get("q") === "static")
      document.body.classList.add("fallback");
    else setActive(true);
    revealAnchor();
    window.addEventListener("hashchange", revealAnchor);
    return () => window.removeEventListener("hashchange", revealAnchor);
  }, []);
  return (
    <>
      {active && <Stage showPanel={showPanel} />}
      <Workshop panel={panel} />
    </>
  );
}
