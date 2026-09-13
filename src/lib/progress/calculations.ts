export interface SetPerformance {
  weight: number;
  reps: number;
}

/** Epley formula - simple, deterministic, and the most common estimated-1RM approach. */
export function estimateOneRepMax(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export function calculateVolume(sets: SetPerformance[]): number {
  return sets.reduce((total, set) => total + set.weight * set.reps, 0);
}

export function bestSet(sets: SetPerformance[]): SetPerformance | null {
  if (sets.length === 0) return null;
  return sets.reduce((best, set) =>
    estimateOneRepMax(set.weight, set.reps) > estimateOneRepMax(best.weight, best.reps) ? set : best
  );
}

export interface PrCheckResult {
  isNewPr: boolean;
  estimated1RM: number;
  previousBestEstimated1RM: number | null;
}

/**
 * Deterministic PR check: a set is a new personal record if its estimated 1RM
 * beats every previous set on record for that exercise. Pass the user's full
 * prior best (not just the current session) so history-wide PRs are caught.
 */
export function checkPersonalRecord(
  candidate: SetPerformance,
  previousBest: SetPerformance | null
): PrCheckResult {
  const estimated1RM = estimateOneRepMax(candidate.weight, candidate.reps);
  const previousBestEstimated1RM = previousBest
    ? estimateOneRepMax(previousBest.weight, previousBest.reps)
    : null;

  const isNewPr =
    estimated1RM > 0 && (previousBestEstimated1RM === null || estimated1RM > previousBestEstimated1RM);

  return { isNewPr, estimated1RM, previousBestEstimated1RM };
}
