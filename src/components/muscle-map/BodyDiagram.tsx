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
  primary: "fill-primary transition-colors duration-300",
  secondary: "fill-primary/45 transition-colors duration-300",
  none: "fill-muted transition-colors duration-300",
};

const STROKE: Record<Highlight, string> = {
  primary: "stroke-primary/80",
  secondary: "stroke-primary/60",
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
      <g className="fill-muted/60">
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
