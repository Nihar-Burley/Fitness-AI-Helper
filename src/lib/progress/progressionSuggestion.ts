import type { TrackingType } from "@prisma/client";
import {
  TRACKING_FIELDS,
  inputsFromMeasurement,
  measurementFromInputs,
  type SetMeasurement,
} from "@/lib/exercises/trackingType";

export type SetPerformance = SetMeasurement;

export interface ProgressionSuggestion {
  basis: SetPerformance;
  /** Suggested load input: weight, added weight, assistance (goes *down*), or km for cardio. */
  suggestedWeight: number;
  /** Suggested amount input, in the target's unit: reps, seconds, meters, or minutes. */
  suggestedReps: number;
  /** The suggestion as a set, for display with formatSet. */
  suggested: SetMeasurement;
  rationale: string;
}

const roundHalf = (n: number) => Math.round(n * 2) / 2;

const UNIT_WORDS = { reps: "rep", sec: "second", m: "meter", min: "minute" } as const;

/**
 * Deterministic double-progression suggestion: climb the target range at a fixed load, then
 * progress the load once every set reaches the top of the range. What "progress the load" means
 * depends on the tracking type - add weight, add weight to a bodyweight move, *remove* assistance,
 * or (for holds and cardio) keep extending the time. Never invents data - only reads the sets
 * passed in. Targets and suggestions are in the logging inputs' units (e.g. minutes for cardio).
 */
export function computeProgressionSuggestion(
  lastSets: SetPerformance[],
  targetMin: number,
  targetMax: number,
  weightIncrement = 2.5,
  trackingType: TrackingType = "WEIGHT_REPS"
): ProgressionSuggestion | null {
  if (lastSets.length === 0) return null;

  const fields = TRACKING_FIELDS[trackingType];
  const inputs = (set: SetPerformance) => inputsFromMeasurement(trackingType, set);
  const unitWord = UNIT_WORDS[fields.amountUnit];
  const plural = (n: number) => `${n} ${unitWord}${n === 1 ? "" : "s"}`;
  const assisted = trackingType === "ASSISTED_BODYWEIGHT";

  // The set that best represents the working load: heaviest (least assistance), then most done.
  const basis = lastSets.reduce((best, set) => {
    const a = inputs(set);
    const b = inputs(best);
    const heavier = assisted ? a.load < b.load : a.load > b.load;
    return heavier || (a.load === b.load && a.amount > b.amount) ? set : best;
  });
  const basisLoad = inputs(basis).load;

  const build = (load: number, next: number, rationale: string): ProgressionSuggestion => ({
    basis,
    suggestedWeight: load,
    suggestedReps: next,
    suggested: measurementFromInputs(trackingType, load, next),
    rationale,
  });

  const allAtOrAboveMax = lastSets.every((set) => inputs(set).amount >= targetMax);

  if (allAtOrAboveMax) {
    if (trackingType === "DURATION" || trackingType === "TIME_DISTANCE") {
      // Holds and cardio progress by time, not by strapping on a plate.
      const step = trackingType === "TIME_DISTANCE" ? 5 : fields.amountStep;
      const next = targetMax + step;
      return build(basisLoad, next, `You reached ${plural(targetMax)} every time - try extending to ${plural(next)}.`);
    }
    if (assisted) {
      const next = roundHalf(Math.max(0, basisLoad - weightIncrement));
      return build(
        next,
        targetMin,
        next === 0
          ? `You hit ${targetMax}+ reps on every set - try it with no assistance.`
          : `You hit ${targetMax}+ reps on every set - try ${weightIncrement} kg less assistance.`
      );
    }
    return build(
      roundHalf(basisLoad + weightIncrement),
      targetMin,
      trackingType === "BODYWEIGHT_REPS" && basisLoad === 0
        ? `You hit ${targetMax}+ reps on every set - try adding ${weightIncrement} kg, or a harder variation.`
        : fields.amountUnit === "m"
          ? `You covered ${targetMax} m+ on every set - try adding weight.`
          : `You hit ${targetMax}+ reps on every set - try adding weight.`
    );
  }

  const minDone = Math.min(...lastSets.map((set) => inputs(set).amount));
  const next = Math.min(targetMax, minDone + fields.amountStep);
  const away = Math.round((targetMax - minDone) * 10) / 10;

  return build(
    basisLoad,
    next,
    away <= 0 ? `Keep the same load and aim to add ${plural(fields.amountStep)}.` : `You're ${plural(away)} away from progressing.`
  );
}
