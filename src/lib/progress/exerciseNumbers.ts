import type { TrackingType } from "@prisma/client";
import { bestSetOf, estimateOneRepMax, formatSet, type SetMeasurement } from "@/lib/exercises/trackingType";
import { getPreviousPerformance } from "./previousPerformance";
import { getAllTimeBestSet } from "./bestPerformance";

/**
 * "Your numbers" on the exercise page: the best set of the last completed session, the best set
 * ever, and (for weight × reps lifts) the estimated one-rep max from that best set. Weight × reps
 * values are split as "145 × 10" with the unit "kg" underneath, as in the design; other tracking
 * types use their normal wording ("30s", "12 reps") with no separate unit.
 */
export interface NumberCell {
  value: string;
  unit: string | null;
}

export interface ExerciseNumbers {
  lastTime: NumberCell & { date: Date; setCount: number };
  best: NumberCell;
  estimatedMax: number | null;
}

function trim(n: number) {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

export function toCell(set: SetMeasurement, type: TrackingType): NumberCell {
  if (type === "WEIGHT_REPS") return { value: `${trim(set.weight)} × ${set.reps}`, unit: "kg" };
  return { value: formatSet(set, type), unit: null };
}

export async function getExerciseNumbers(
  userId: string,
  exerciseId: string,
  trackingType: TrackingType
): Promise<ExerciseNumbers | null> {
  const [previous, best] = await Promise.all([
    getPreviousPerformance(userId, exerciseId),
    getAllTimeBestSet(userId, exerciseId, trackingType),
  ]);
  const lastBest = previous ? bestSetOf(previous.sets, trackingType) : null;
  if (!previous || !lastBest || !best) return null;

  const oneRepMax = trackingType === "WEIGHT_REPS" ? estimateOneRepMax(best.weight, best.reps) : 0;
  return {
    lastTime: { ...toCell(lastBest, trackingType), date: previous.performedAt, setCount: previous.sets.length },
    best: toCell(best, trackingType),
    estimatedMax: oneRepMax > 0 ? Math.round(oneRepMax) : null,
  };
}
