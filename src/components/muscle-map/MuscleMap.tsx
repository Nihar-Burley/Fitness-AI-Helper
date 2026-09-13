import type { MuscleGroup } from "@prisma/client";
import { viewsNeeded } from "@/lib/exercises/muscleViews";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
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
          <BodyDiagram key={view} view={view} primaryMuscle={primaryMuscle} secondaryMuscles={secondaryMuscles} />
        ))}
      </div>
      {!compact && (
        <dl className="mt-3 flex flex-col gap-1.5 text-sm">
          <div className="flex items-center gap-2">
            <span aria-hidden className="inline-block size-3 rounded-sm bg-orange-500 dark:bg-orange-400 gym:bg-amber-400" />
            <dt className="font-medium text-slate-700 dark:text-slate-200 gym:text-neutral-200">Primary:</dt>
            <dd className="text-slate-900 dark:text-white gym:text-white">{MUSCLE_LABELS[primaryMuscle]}</dd>
          </div>
          {secondaryMuscles.length > 0 && (
            <div className="flex items-start gap-2">
              <span
                aria-hidden
                className="mt-1 inline-block size-3 rounded-sm bg-orange-300/70 dark:bg-orange-500/50 gym:bg-amber-400/40"
              />
              <dt className="font-medium text-slate-700 dark:text-slate-200 gym:text-neutral-200">Secondary:</dt>
              <dd className="text-slate-700 dark:text-slate-300 gym:text-neutral-300">
                {secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(", ")}
              </dd>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}
