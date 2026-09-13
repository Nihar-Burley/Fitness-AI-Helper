export interface SetPerformance {
  weight: number;
  reps: number;
}

export interface ProgressionSuggestion {
  basis: SetPerformance;
  suggestedWeight: number;
  suggestedReps: number;
  rationale: string;
}

/**
 * Deterministic double-progression suggestion: climb the rep range at a fixed
 * weight, then step the weight up once every set reaches the top of the range.
 * Never invents data - only reads the sets actually passed in.
 */
export function computeProgressionSuggestion(
  lastSets: SetPerformance[],
  targetRepMin: number,
  targetRepMax: number,
  weightIncrement = 2.5
): ProgressionSuggestion | null {
  if (lastSets.length === 0) return null;

  const basis = lastSets.reduce((best, set) =>
    set.weight > best.weight || (set.weight === best.weight && set.reps > best.reps) ? set : best
  );

  const allAtOrAboveMax = lastSets.every((set) => set.reps >= targetRepMax);

  if (allAtOrAboveMax) {
    return {
      basis,
      suggestedWeight: Math.round((basis.weight + weightIncrement) * 2) / 2,
      suggestedReps: targetRepMin,
      rationale: `You hit ${targetRepMax}+ reps on every set last time - try adding weight.`,
    };
  }

  const minReps = Math.min(...lastSets.map((set) => set.reps));
  const nextReps = Math.min(targetRepMax, minReps + 1);
  const repsAway = targetRepMax - minReps;

  return {
    basis,
    suggestedWeight: basis.weight,
    suggestedReps: nextReps,
    rationale:
      repsAway <= 0
        ? "Keep the same weight and aim to add a rep."
        : `You're ${repsAway} rep${repsAway === 1 ? "" : "s"} away from progressing to the next weight.`,
  };
}
