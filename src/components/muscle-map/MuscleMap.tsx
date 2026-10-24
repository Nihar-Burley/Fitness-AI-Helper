import type { MuscleGroup } from "@prisma/client";
import { viewsNeeded } from "@/lib/exercises/muscleViews";
import { BodyDiagram } from "./BodyDiagram";

// The primary/secondary legend lives in TargetMuscles, which wraps this diagram on the exercise
// page, so the map itself is just the figures.
interface MuscleMapProps {
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  compact?: boolean;
  /** Draw each figure on a muted rounded panel (default); false for figures that sit on a card. */
  framed?: boolean;
}

export function MuscleMap({ primaryMuscle, secondaryMuscles, compact = false, framed = true }: MuscleMapProps) {
  const views = viewsNeeded([primaryMuscle, ...secondaryMuscles]);

  return (
    <div>
      <div className="flex items-start justify-center gap-4">
        {views.map((view) => (
          <div key={view} className="flex flex-col items-center gap-1.5">
            <div className={framed ? "rounded-lg bg-muted p-2" : undefined}>
              <BodyDiagram view={view} primaryMuscle={primaryMuscle} secondaryMuscles={secondaryMuscles} />
            </div>
            {!compact && <p className="text-sm text-muted-foreground capitalize">{view}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
