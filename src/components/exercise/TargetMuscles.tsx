"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Box, RotateCcw, Layers } from "lucide-react";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
import type { MuscleGroup } from "@prisma/client";
import { PRIMARY_HEX, SECONDARY_HEX } from "@/lib/exercises/muscleColors";
import { cn } from "@/lib/utils";

// WebGL can't render on the server and three.js shouldn't block first paint, so the viewer is
// client-only and lazily loaded - it only downloads once someone opens the 3D tab.
const MuscleViewer3D = dynamic(() => import("./MuscleViewer3D"), {
  ssr: false,
  loading: () => <div className="h-72 w-full animate-pulse rounded-xl bg-muted/40" />,
});

type Mode = "3d" | "2d";

function LegendRow({ hex, label, muscles }: { hex: string; label: string; muscles: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-1 size-2.5 shrink-0 rounded-full" style={{ background: hex }} aria-hidden />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-foreground">{muscles}</p>
      </div>
    </div>
  );
}

/**
 * Target muscles, as one component with two views:
 *   - "3D" - a rotatable figure with the worked muscles lit up
 *   - "2D" - the flat front/back diagrams, which stay the precise reference
 *
 * The 2D content is passed in as a slot rather than imported here, so server-rendered
 * components (MuscleMap, MuscleIllustration) can be handed to this client component as
 * children instead of being forced across the client boundary themselves.
 */
export function TargetMuscles({
  primaryMuscle,
  secondaryMuscles,
  modelUrl,
  twoD,
  defaultMode = "3d",
}: {
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  /** Path to an anatomical .glb in /public. Omit to use the procedural mannequin. */
  modelUrl?: string;
  twoD: React.ReactNode;
  defaultMode?: Mode;
}) {
  const [mode, setMode] = useState<Mode>(defaultMode);

  const options: { value: Mode; label: string; icon: typeof Box }[] = [
    { value: "3d", label: "3D", icon: Box },
    { value: "2d", label: "2D", icon: Layers },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Target muscles</p>

        <div role="tablist" aria-label="Diagram view" className="inline-flex items-center gap-0.5 rounded-lg bg-muted p-0.5">
          {options.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => setMode(value)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                mode === value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </div>

      {mode === "3d" ? (
        <div className="flex flex-col gap-2">
          <MuscleViewer3D
            primaryMuscle={primaryMuscle}
            secondaryMuscles={secondaryMuscles}
            modelUrl={modelUrl}
            className="h-72 w-full cursor-grab overflow-hidden rounded-xl active:cursor-grabbing"
          />
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
            <RotateCcw className="size-3" aria-hidden />
            Drag to rotate — sideways to spin, up or down to tilt
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">{twoD}</div>
      )}

      {/* One legend for both views, so the colour coding means the same thing either way */}
      <div className="flex flex-col gap-2.5 border-t border-border/50 pt-3">
        <LegendRow hex={PRIMARY_HEX} label="Primary" muscles={MUSCLE_LABELS[primaryMuscle]} />
        {secondaryMuscles.length > 0 && (
          <LegendRow
            hex={SECONDARY_HEX}
            label="Secondary"
            muscles={secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(", ")}
          />
        )}
      </div>
    </div>
  );
}