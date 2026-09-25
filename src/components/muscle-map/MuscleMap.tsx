import type { MuscleGroup } from "@prisma/client";
import { viewsNeeded } from "@/lib/exercises/muscleViews";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
import { PRIMARY_HEX, SECONDARY_HEX } from "@/lib/exercises/muscleColors";
import { BodyDiagram } from "./BodyDiagram";

interface MuscleMapProps {
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  compact?: boolean;
}

export function MuscleMap({ primaryMuscle, secondaryMuscles, compact = false }: MuscleMapProps) {
  const views = viewsNeeded([primaryMuscle, ...secondaryMuscles]);

  return (
    <div>
      <div className="flex items-start justify-center gap-4">
        {views.map((view) => (
          <div key={view} className="flex flex-col items-center gap-1.5">
            {/* Dark backdrop so the diagram's dark schematic palette (see BodyDiagram.tsx) reads
                as an intentional frame, the same way the 3D tab gets its own dark studio
                background, instead of floating flat on the light card behind it. */}
            <div className="rounded-lg bg-[#15171b] p-2">
              <BodyDiagram view={view} primaryMuscle={primaryMuscle} secondaryMuscles={secondaryMuscles} />
            </div>
            {!compact && <p className="text-xs text-muted-foreground capitalize">{view}</p>}
          </div>
        ))}
      </div>
      {!compact && (
        <dl className="mt-3 flex flex-col gap-1.5 text-sm">
          <div className="flex items-center gap-2">
            <span aria-hidden className="inline-block size-3 rounded-sm" style={{ background: PRIMARY_HEX }} />
            <dt className="font-medium text-foreground/80">Primary:</dt>
            <dd className="font-medium text-foreground">{MUSCLE_LABELS[primaryMuscle]}</dd>
          </div>
          {secondaryMuscles.length > 0 && (
            <div className="flex items-start gap-2">
              <span
                aria-hidden
                className="mt-1 inline-block size-3 rounded-sm"
                style={{ background: SECONDARY_HEX }}
              />
              <dt className="font-medium text-foreground/80">Secondary:</dt>
              <dd className="text-foreground/80">{secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(", ")}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}
