import type { MuscleGroup } from "@prisma/client";
import { FRONT_REGIONS, BACK_REGIONS, SILHOUETTE_PATHS, type RegionShape } from "./regions";
import type { BodyView } from "@/lib/exercises/muscleViews";

type Highlight = "primary" | "secondary" | "none";

function highlightFor(muscle: MuscleGroup, primary: MuscleGroup, secondary: MuscleGroup[]): Highlight {
  if (muscle === primary) return "primary";
  if (secondary.includes(muscle)) return "secondary";
  return "none";
}

const FILL: Record<Highlight, string> = {
  primary: "fill-orange-500 dark:fill-orange-400 gym:fill-amber-400",
  secondary: "fill-orange-300/70 dark:fill-orange-500/50 gym:fill-amber-400/40",
  none: "fill-slate-200 dark:fill-slate-700 gym:fill-neutral-800",
};

const STROKE: Record<Highlight, string> = {
  primary: "stroke-orange-700 dark:stroke-orange-200 gym:stroke-amber-200",
  secondary: "stroke-orange-500 dark:stroke-orange-300 gym:stroke-amber-300",
  none: "stroke-transparent",
};

interface BodyDiagramProps {
  view: BodyView;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
}

export function BodyDiagram({ view, primaryMuscle, secondaryMuscles }: BodyDiagramProps) {
  const regions: RegionShape[] = view === "front" ? FRONT_REGIONS : BACK_REGIONS;

  return (
    <svg
      viewBox="0 0 200 400"
      className="h-auto w-full max-w-[180px]"
      role="img"
      aria-label={`${view === "front" ? "Front" : "Back"} view of body highlighting targeted muscles`}
    >
      <g className="fill-slate-100 dark:fill-slate-800 gym:fill-neutral-900">
        {SILHOUETTE_PATHS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g>
        {regions.map((region, i) => {
          const state = highlightFor(region.muscle, primaryMuscle, secondaryMuscles);
          return (
            <path
              key={`${region.muscle}-${i}`}
              d={region.d}
              className={`${FILL[state]} ${STROKE[state]}`}
              strokeWidth={state === "primary" ? 2.5 : state === "secondary" ? 1.5 : 0}
              strokeDasharray={state === "secondary" ? "3 2" : undefined}
            />
          );
        })}
      </g>
    </svg>
  );
}
