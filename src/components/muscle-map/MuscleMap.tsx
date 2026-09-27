import type { MuscleGroup } from "@prisma/client";
import { viewsNeeded } from "@/lib/exercises/muscleViews";
import { BodyDiagram } from "./BodyDiagram";

// The primary/secondary legend lives in TargetMuscles, which wraps this diagram on the exercise
// page, so the map itself is just the figures.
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
            <div className="rounded-lg bg-muted p-2">
              <BodyDiagram view={view} primaryMuscle={primaryMuscle} secondaryMuscles={secondaryMuscles} />
            </div>
            {!compact && <p className="text-sm text-muted-foreground capitalize">{view}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
