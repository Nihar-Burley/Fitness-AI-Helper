interface EstimatableExercise {
  targetSets: number;
  restSeconds: number;
}

const SECONDS_PER_SET_WORK = 40;

/** Rough estimated workout duration: working time per set plus rest between sets. */
export function estimateWorkoutMinutes(exercises: EstimatableExercise[]): number {
  const totalSeconds = exercises.reduce((sum, e) => {
    const workSeconds = e.targetSets * SECONDS_PER_SET_WORK;
    const restSeconds = Math.max(0, e.targetSets - 1) * e.restSeconds;
    return sum + workSeconds + restSeconds;
  }, 0);
  return Math.max(5, Math.round(totalSeconds / 60));
}
