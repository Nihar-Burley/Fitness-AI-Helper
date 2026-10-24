import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { WORKOUT_TEMPLATES, type WorkoutTemplate } from "@/lib/workouts/templates";

/** Same fallbacks the apply route uses for a template exercise without its own targets. */
const TEMPLATE_DEFAULTS = { targetSets: 3, restSeconds: 90 };

export interface PlanDay {
  /** "Day 1": the template's own label, or the day's position when it has none. */
  label: string;
  name: string;
  exerciseCount: number;
}

export interface PlanSummary {
  id: string;
  name: string;
  description: string;
  daysPerWeek: number;
  /** "about 29 min" for one length, "30–31 min" when the days differ. */
  minutesLabel: string;
  days: PlanDay[];
}

export function summarizePlan(template: WorkoutTemplate): PlanSummary {
  const minutes = template.workouts.map((w) =>
    estimateWorkoutMinutes(w.exercises.map((e) => ({ ...TEMPLATE_DEFAULTS, ...e })))
  );
  const low = Math.min(...minutes);
  const high = Math.max(...minutes);
  return {
    id: template.id,
    name: template.name,
    description: template.description,
    daysPerWeek: template.workouts.length,
    minutesLabel: low === high ? `about ${low} min` : `${low}–${high} min`,
    days: template.workouts.map((w, i) => ({
      label: w.dayLabel ?? `Day ${i + 1}`,
      name: w.name,
      exerciseCount: w.exercises.length,
    })),
  };
}

/** Every ready-made plan, fewest training days first (the order the landing page uses). */
export function getPlanSummaries(): PlanSummary[] {
  return WORKOUT_TEMPLATES.map(summarizePlan).sort((a, b) => a.daysPerWeek - b.daysPerWeek);
}
