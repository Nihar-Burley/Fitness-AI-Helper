import type { TrackingType } from "@prisma/client";
import { bestSetOf, compareSets, estimateOneRepMax, amountOf, type SetMeasurement } from "@/lib/exercises/trackingType";

export { estimateOneRepMax };

export type SetPerformance = SetMeasurement;

/** Plain weight x reps tonnage. Callers mixing tracking types should use `volumeOfExercises`. */
export function calculateVolume(sets: readonly SetPerformance[]): number {
  return sets.reduce((total, set) => total + set.weight * set.reps, 0);
}

export function bestSet<T extends SetPerformance>(sets: readonly T[], trackingType: TrackingType = "WEIGHT_REPS"): T | null {
  return bestSetOf(sets, trackingType);
}

export interface PrCheckResult {
  isNewPr: boolean;
  /** Estimated 1RM for WEIGHT_REPS sets; 0 for every other tracking type. */
  estimated1RM: number;
  previousBestEstimated1RM: number | null;
}

/**
 * Deterministic PR check: a set is a new personal record if it beats every previous set on
 * record for that exercise, by the tracking type's own measure (estimated 1RM, most reps,
 * longest hold, heaviest carry - see compareSets). Pass the user's full prior best (not just the
 * current session) so history-wide PRs are caught.
 */
export function checkPersonalRecord(
  candidate: SetPerformance,
  previousBest: SetPerformance | null,
  trackingType: TrackingType = "WEIGHT_REPS"
): PrCheckResult {
  const isWeightReps = trackingType === "WEIGHT_REPS";
  const estimated1RM = isWeightReps ? estimateOneRepMax(candidate.weight, candidate.reps) : 0;
  const previousBestEstimated1RM =
    isWeightReps && previousBest ? estimateOneRepMax(previousBest.weight, previousBest.reps) : null;

  // A set with nothing measured (0 reps / 0 kg for weight & reps) can never be a record.
  const measurable = isWeightReps ? estimated1RM > 0 : amountOf(candidate, trackingType) > 0;
  const isNewPr = measurable && (previousBest === null || compareSets(candidate, previousBest, trackingType) > 0);

  return { isNewPr, estimated1RM, previousBestEstimated1RM };
}
