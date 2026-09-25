"use client";

import dynamic from "next/dynamic";
import type { MuscleGroup } from "@prisma/client";

const MuscleViewer3D = dynamic(() => import("./MuscleViewer3D"), {
  ssr: false,
  loading: () => <div className="h-64 w-full animate-pulse rounded-xl bg-muted/40" />,
});

/**
 * Client-only entry point so the WebGL viewer (and the three.js/fiber bundle) is never part of
 * the server render for this Server Component page - same pattern as HeroSceneLoader.
 */
export function MuscleViewer3DLoader(props: {
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  className?: string;
}) {
  return <MuscleViewer3D {...props} />;
}
