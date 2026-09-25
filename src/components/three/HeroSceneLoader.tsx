"use client";

import dynamic from "next/dynamic";

const HeroScene3D = dynamic(() => import("./HeroScene3D").then((mod) => mod.HeroScene3D), {
  ssr: false,
});

/**
 * Client-only entry point so the WebGL scene (and its ~600kb three.js/fiber bundle) is never
 * part of the server render and is code-split out of the main landing page chunk.
 */
export function HeroSceneLoader() {
  return <HeroScene3D />;
}
