"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Box, Layers, RotateCcw } from "lucide-react";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
import type { MuscleGroup } from "@prisma/client";
import { PRIMARY_COLOR, SECONDARY_COLOR } from "@/lib/exercises/muscleColors";

// WebGL can't render on the server and three.js shouldn't block first paint, so the viewer is
// client-only and lazily loaded - it only downloads once someone opens the 3D view.
const MuscleViewer3D = dynamic(() => import("./MuscleViewer3D"), {
  ssr: false,
  loading: () => <div className="h-72 w-full animate-pulse rounded-xl bg-muted/40" />,
});

function Legend({ primaryMuscle, secondaryMuscles }: { primaryMuscle: MuscleGroup; secondaryMuscles: MuscleGroup[] }) {
  return (
    <ul className="flex flex-col gap-2" aria-label="Muscles worked">
      <li className="flex items-center gap-2 text-[13.5px] font-semibold">
        <span className="size-3 shrink-0 rounded-[4px]" style={{ background: PRIMARY_COLOR }} aria-hidden />
        {MUSCLE_LABELS[primaryMuscle]} (main)
      </li>
      {secondaryMuscles.map((m) => (
        <li key={m} className="flex items-center gap-2 text-[13.5px] font-semibold">
          <span className="size-3 shrink-0 rounded-[4px]" style={{ background: SECONDARY_COLOR }} aria-hidden />
          {MUSCLE_LABELS[m]}
        </li>
      ))}
    </ul>
  );
}

/**
 * Muscle tile (redesign round 3): the flat front/back figures with a legend beside them, and a
 * "View in 3D" switch to the rotatable model. The 2D figures are passed in as a slot so the
 * server-rendered diagrams don't have to cross the client boundary.
 */
export function TargetMuscles({
  primaryMuscle,
  secondaryMuscles,
  modelUrl,
  twoD,
}: {
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  /** Path to an anatomical .glb in /public. Omit to use the procedural mannequin. */
  modelUrl?: string;
  twoD: React.ReactNode;
}) {
  const [show3d, setShow3d] = useState(false);

  if (show3d) {
    return (
      <div className="flex flex-col gap-3">
        <MuscleViewer3D
          primaryMuscle={primaryMuscle}
          secondaryMuscles={secondaryMuscles}
          modelUrl={modelUrl}
          className="h-72 w-full cursor-grab overflow-hidden rounded-xl active:cursor-grabbing"
        />
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <RotateCcw className="size-3" aria-hidden />
          Drag to rotate: sideways to spin, up or down to tilt
        </p>
        <div className="flex items-end justify-between gap-3">
          <Legend primaryMuscle={primaryMuscle} secondaryMuscles={secondaryMuscles} />
          <button
            type="button"
            onClick={() => setShow3d(false)}
            className="flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-[13px] font-semibold text-muted-foreground hover:text-foreground"
          >
            <Layers className="size-4" aria-hidden />
            Back to 2D
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <div className="min-w-0">{twoD}</div>
      <div className="flex flex-col gap-2">
        <Legend primaryMuscle={primaryMuscle} secondaryMuscles={secondaryMuscles} />
        <button
          type="button"
          onClick={() => setShow3d(true)}
          className="flex min-h-11 items-center gap-1.5 rounded-lg text-[13px] font-semibold text-muted-foreground hover:text-foreground"
        >
          <Box className="size-4" aria-hidden />
          View in 3D
        </button>
      </div>
    </div>
  );
}
