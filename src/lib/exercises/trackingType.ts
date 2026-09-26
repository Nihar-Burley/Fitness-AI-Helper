/**
 * How each exercise's sets are measured (Exercise.trackingType) - the single place that knows
 * which inputs a set has, how they map to stored columns, how to display a set, what makes one
 * set better than another (PRs), and whether it counts toward tonnage. Pure and client-safe: used
 * by API routes, server pages, and the active-workout screen alike.
 */
import type { Equipment, ExerciseCategory, TrackingType } from "@prisma/client";

export const ALL_TRACKING_TYPES: TrackingType[] = [
  "WEIGHT_REPS",
  "BODYWEIGHT_REPS",
  "ASSISTED_BODYWEIGHT",
  "DURATION",
  "WEIGHT_DISTANCE",
  "TIME_DISTANCE",
];

export const TRACKING_TYPE_LABELS: Record<TrackingType, string> = {
  WEIGHT_REPS: "Weight & reps",
  BODYWEIGHT_REPS: "Bodyweight reps",
  ASSISTED_BODYWEIGHT: "Assisted bodyweight",
  DURATION: "Duration",
  WEIGHT_DISTANCE: "Weight & distance",
  TIME_DISTANCE: "Time & distance",
};

export const TRACKING_TYPE_DESCRIPTIONS: Record<TrackingType, string> = {
  WEIGHT_REPS: "Log weight and reps. PRs use your estimated one-rep max.",
  BODYWEIGHT_REPS: "Log reps, plus any added weight. PRs are your most reps in a set.",
  ASSISTED_BODYWEIGHT: "Log reps and the machine's assistance - less assistance is harder. PRs are your most reps.",
  DURATION: "Log how long you held or worked, plus any added weight. PRs are your longest time.",
  WEIGHT_DISTANCE: "Log the load and distance covered. PRs are your heaviest load.",
  TIME_DISTANCE: "Log minutes and, optionally, distance. PRs are your longest distance, then fastest time.",
};

/** A logged (or about-to-be-logged) set, in the shape the database stores it. */
export interface SetMeasurement {
  weight: number;
  reps: number;
  durationSeconds?: number | null;
  distanceMeters?: number | null;
}

// ---------------------------------------------------------------------------------------------
// Assigning a type to an exercise
// ---------------------------------------------------------------------------------------------

/** Exercises measured by time, by slug: strength holds plus time-based conditioning. */
const DURATION_SLUGS = new Set([
  "plank",
  "side-plank",
  "high-plank",
  "reverse-plank",
  "trx-plank",
  "trx-side-plank",
  "dead-hang",
  "ring-dead-hang",
  "plate-pinch-hold",
  "wall-sit",
  "l-sit",
  "v-sit",
  "planche",
  "front-lever",
  "bird-dog-hold",
  "thoracic-bridge",
  // Conditioning done for time, not distance.
  "jump-rope",
  "jumping-jacks",
  "battle-ropes",
  "stair-climber",
]);

const WEIGHT_DISTANCE_SLUGS = new Set(["farmer-s-carry", "kettlebell-farmer-s-walk", "sled-row", "sled-push"]);

/** Machine and steady-state cardio, where distance is part of the result. */
const TIME_DISTANCE_SLUGS = new Set([
  "treadmill-walk",
  "incline-treadmill-walk",
  "treadmill-run",
  "stationary-bike",
  "recumbent-bike",
  "elliptical-trainer",
  "rowing-machine",
  "air-bike",
]);

const ASSISTED_SLUGS = new Set(["assisted-pull-up-machine", "machine-assisted-dips"]);

/** OTHER-equipment exercises that are still bodyweight movements (balls, rings, wheel, box, rope). */
const BODYWEIGHT_OTHER_SLUGS = new Set([
  "ab-wheel-rollout",
  "ball-pike",
  "box-jump",
  "captain-s-chair-knee-raise",
  "captain-s-chair-leg-raise",
  "ring-dips",
  "ring-face-pull",
  "rings-inverted-row",
  "rope-climb",
  "stability-ball-hip-bridge",
  "stability-ball-knee-tuck",
  "stability-ball-push-up",
  "swiss-ball-leg-curl",
]);

/** Equipment that doesn't put a measurable load in your hands - bands and straps included. */
const NO_EXTERNAL_LOAD = new Set<Equipment>(["BODYWEIGHT", "BENCH", "SUSPENSION_TRAINER", "RESISTANCE_BAND"]);

/**
 * The tracking type an exercise should have: every stretch is held for time; then explicit lists
 * for holds, carries, machine cardio, and assisted machines; then "no external load" equipment
 * means bodyweight reps, and everything else is weight & reps. Used by the seed, the RepDB
 * import, and the data migrations.
 */
export function assignTrackingType(exercise: {
  slug: string;
  equipment: readonly Equipment[];
  category?: ExerciseCategory;
}): TrackingType {
  if (exercise.category === "MOBILITY") return "DURATION";
  if (DURATION_SLUGS.has(exercise.slug)) return "DURATION";
  if (TIME_DISTANCE_SLUGS.has(exercise.slug)) return "TIME_DISTANCE";
  if (WEIGHT_DISTANCE_SLUGS.has(exercise.slug)) return "WEIGHT_DISTANCE";
  if (ASSISTED_SLUGS.has(exercise.slug)) return "ASSISTED_BODYWEIGHT";
  if (BODYWEIGHT_OTHER_SLUGS.has(exercise.slug)) return "BODYWEIGHT_REPS";
  if (exercise.equipment.length > 0 && exercise.equipment.every((e) => NO_EXTERNAL_LOAD.has(e))) {
    return "BODYWEIGHT_REPS";
  }
  return "WEIGHT_REPS";
}

// ---------------------------------------------------------------------------------------------
// Inputs and units
// ---------------------------------------------------------------------------------------------

type StoredField = "weight" | "reps" | "durationSeconds" | "distanceMeters";

/**
 * The logging UI always shows two inputs: a "load" input (usually kg) and an "amount" input
 * (reps, seconds, meters, or minutes). Each maps to a stored SetLog column with a scale factor -
 * cardio collects km and minutes but stores meters and seconds.
 */
export interface TrackingFieldConfig {
  loadLabel: string;
  /** Whether a set can be logged with 0 in the load input. */
  loadOptional: boolean;
  /**
   * Hide the load input behind an "Add weight" toggle unless the set already has load. For
   * bodyweight reps and holds the load is *added* weight (vest, belt, plate) that most sets don't
   * have, so a pull-up or plank should just ask for reps or time.
   */
  loadHiddenByDefault: boolean;
  loadField: "weight" | "distanceMeters";
  /** Stored units per input unit (1000 for km -> meters). */
  loadScale: number;
  loadStep: number;
  amountLabel: string;
  amountUnit: "reps" | "sec" | "m" | "min";
  /** Used in prompts like "Enter reps to complete this set". */
  amountNoun: string;
  amountStep: number;
  amountDecimals: number;
  amountField: "reps" | "durationSeconds" | "distanceMeters";
  /** Stored units per input unit (60 for minutes -> seconds). */
  amountScale: number;
  /** Show the start/stop stopwatch that fills the amount input. */
  hasTimer: boolean;
  /** Labels for the target range in the workout builder, which is in the amount's input unit. */
  targetMinLabel: string;
  targetMaxLabel: string;
  targetLimit: number;
  /** Prescription a newly added exercise starts with, in the amount's input unit. */
  defaultTarget: { sets: number; min: number; max: number; restSeconds: number };
}

const KG_LOAD = { loadField: "weight", loadScale: 1, loadStep: 2.5 } as const;
const REPS_AMOUNT = {
  amountLabel: "Reps",
  amountUnit: "reps",
  amountNoun: "reps",
  amountStep: 1,
  amountDecimals: 0,
  amountField: "reps",
  amountScale: 1,
  hasTimer: false,
  targetMinLabel: "Rep min",
  targetMaxLabel: "Rep max",
  targetLimit: 100,
  defaultTarget: { sets: 3, min: 8, max: 12, restSeconds: 90 },
} as const;

export const TRACKING_FIELDS: Record<TrackingType, TrackingFieldConfig> = {
  WEIGHT_REPS: { loadLabel: "Weight (kg)", loadOptional: true, loadHiddenByDefault: false, ...KG_LOAD, ...REPS_AMOUNT },
  BODYWEIGHT_REPS: { loadLabel: "Added weight (kg)", loadOptional: true, loadHiddenByDefault: true, ...KG_LOAD, ...REPS_AMOUNT },
  ASSISTED_BODYWEIGHT: { loadLabel: "Assistance (kg)", loadOptional: true, loadHiddenByDefault: false, ...KG_LOAD, ...REPS_AMOUNT },
  DURATION: {
    loadLabel: "Added weight (kg)",
    loadOptional: true,
    loadHiddenByDefault: true,
    ...KG_LOAD,
    amountLabel: "Time (sec)",
    amountUnit: "sec",
    amountNoun: "the time",
    amountStep: 5,
    amountDecimals: 0,
    amountField: "durationSeconds",
    amountScale: 1,
    hasTimer: true,
    targetMinLabel: "Time min (sec)",
    targetMaxLabel: "Time max (sec)",
    targetLimit: 3600,
    defaultTarget: { sets: 3, min: 30, max: 45, restSeconds: 45 },
  },
  WEIGHT_DISTANCE: {
    loadLabel: "Weight (kg)",
    loadOptional: false,
    loadHiddenByDefault: false,
    ...KG_LOAD,
    amountLabel: "Distance (m)",
    amountUnit: "m",
    amountNoun: "the distance",
    amountStep: 5,
    amountDecimals: 1,
    amountField: "distanceMeters",
    amountScale: 1,
    hasTimer: false,
    targetMinLabel: "Distance min (m)",
    targetMaxLabel: "Distance max (m)",
    targetLimit: 5000,
    defaultTarget: { sets: 3, min: 20, max: 40, restSeconds: 90 },
  },
  TIME_DISTANCE: {
    loadLabel: "Distance (km)",
    loadOptional: true,
    loadHiddenByDefault: false,
    loadField: "distanceMeters",
    loadScale: 1000,
    loadStep: 0.1,
    amountLabel: "Time (min)",
    amountUnit: "min",
    amountNoun: "the time",
    amountStep: 1,
    amountDecimals: 1,
    amountField: "durationSeconds",
    amountScale: 60,
    hasTimer: true,
    targetMinLabel: "Time min (min)",
    targetMaxLabel: "Time max (min)",
    targetLimit: 300,
    defaultTarget: { sets: 1, min: 20, max: 30, restSeconds: 0 },
  },
};

/** Stretches are short holds with little rest - override the DURATION defaults built for planks. */
const MOBILITY_DEFAULT_TARGET = { sets: 2, min: 20, max: 30, restSeconds: 15 };

/** Starting prescription for an exercise newly added to a workout, in its amount's input unit. */
export function defaultPrescription(type: TrackingType, category: ExerciseCategory = "STRENGTH") {
  return category === "MOBILITY" ? MOBILITY_DEFAULT_TARGET : TRACKING_FIELDS[type].defaultTarget;
}

function readStored(set: SetMeasurement, field: StoredField): number {
  return set[field] ?? 0;
}

/** The main measured amount of a set in *stored* units: reps, seconds, or meters. */
export function amountOf(set: SetMeasurement, type: TrackingType): number {
  return readStored(set, TRACKING_FIELDS[type].amountField);
}

/** Builds the stored columns for a set from the two values the logging UI collects. */
export function measurementFromInputs(type: TrackingType, load: number, amount: number): SetMeasurement {
  const fields = TRACKING_FIELDS[type];
  const set: SetMeasurement = { weight: 0, reps: 0, durationSeconds: null, distanceMeters: null };

  const storedLoad = load * fields.loadScale;
  if (fields.loadField === "weight") set.weight = storedLoad;
  else set.distanceMeters = storedLoad > 0 ? Math.round(storedLoad * 10) / 10 : null;

  const storedAmount = amount * fields.amountScale;
  if (fields.amountField === "distanceMeters") set.distanceMeters = Math.round(storedAmount * 10) / 10;
  else set[fields.amountField] = Math.round(storedAmount);

  return set;
}

/** The reverse of measurementFromInputs: a stored set as the two input values (e.g. km, min). */
export function inputsFromMeasurement(type: TrackingType, set: SetMeasurement): { load: number; amount: number } {
  const fields = TRACKING_FIELDS[type];
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    load: round(readStored(set, fields.loadField) / fields.loadScale),
    amount: round(readStored(set, fields.amountField) / fields.amountScale),
  };
}

/** Server-side check that a set carries the fields its exercise's type needs. Returns an error or null. */
export function validateSetForType(set: SetMeasurement, type: TrackingType): string | null {
  const fields = TRACKING_FIELDS[type];
  if (amountOf(set, type) <= 0) return `${fields.amountLabel} must be greater than 0 for this exercise`;
  if (!fields.loadOptional && readStored(set, fields.loadField) <= 0) {
    return `${fields.loadLabel} must be greater than 0 for this exercise`;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------------------------

function trimNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
}

/** 45 -> "45s", 90 -> "1:30", 3725 -> "1:02:05". */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  if (seconds < 60) return `${seconds}s`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = String(seconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${secs}` : `${minutes}:${secs}`;
}

/** 1500 -> "1.5 km", 850 -> "850 m". */
export function formatDistance(meters: number): string {
  return meters >= 1000 ? `${trimNumber(Math.round(meters / 10) / 100)} km` : `${trimNumber(meters)} m`;
}

/** Human-readable set, e.g. "60 kg × 8", "12 reps +10 kg", "45s", "40 kg × 30 m", "25:00 · 4.2 km". */
export function formatSet(set: SetMeasurement, type: TrackingType): string {
  const load = trimNumber(set.weight);
  switch (type) {
    case "WEIGHT_REPS":
      return `${load} kg × ${set.reps}`;
    case "BODYWEIGHT_REPS":
      return set.weight > 0 ? `${set.reps} reps +${load} kg` : `${set.reps} reps`;
    case "ASSISTED_BODYWEIGHT":
      return set.weight > 0 ? `${set.reps} reps · ${load} kg assist` : `${set.reps} reps`;
    case "DURATION": {
      const time = formatDuration(set.durationSeconds ?? 0);
      return set.weight > 0 ? `${time} +${load} kg` : time;
    }
    case "WEIGHT_DISTANCE":
      // Sets logged before tracking types existed have reps but no distance - show what was
      // actually recorded rather than a misleading "0 m".
      if (set.distanceMeters == null && set.reps > 0) return `${load} kg × ${set.reps} reps`;
      return `${load} kg × ${trimNumber(set.distanceMeters ?? 0)} m`;
    case "TIME_DISTANCE": {
      const time = formatDuration(set.durationSeconds ?? 0);
      return set.distanceMeters ? `${time} · ${formatDistance(set.distanceMeters)}` : time;
    }
  }
}

const TARGET_UNIT_SUFFIX: Record<TrackingFieldConfig["amountUnit"], string> = {
  reps: "",
  sec: "s",
  m: " m",
  min: " min",
};

/** Target prescription, e.g. "3 × 8-12 @ 60kg", "3 × 30-45s", "3 × 20-40 m @ 32kg", "1 × 20-30 min". */
export function formatTarget(
  target: { targetSets: number; targetRepMin: number; targetRepMax: number; targetWeight: number | null },
  type: TrackingType
): string {
  const range =
    target.targetRepMax !== target.targetRepMin ? `${target.targetRepMin}-${target.targetRepMax}` : `${target.targetRepMin}`;
  const suffix = TARGET_UNIT_SUFFIX[TRACKING_FIELDS[type].amountUnit];
  const load =
    target.targetWeight && TRACKING_FIELDS[type].loadField === "weight"
      ? type === "ASSISTED_BODYWEIGHT"
        ? ` · ${target.targetWeight}kg assist`
        : ` @ ${target.targetWeight}kg`
      : "";
  return `${target.targetSets} × ${range}${suffix}${load}`;
}

// ---------------------------------------------------------------------------------------------
// Records and volume
// ---------------------------------------------------------------------------------------------

/** Epley formula - simple, deterministic, and the most common estimated-1RM approach. */
export function estimateOneRepMax(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

/**
 * Positive if `a` is a better set than `b` for this tracking type, negative if worse, 0 if equal.
 * - WEIGHT_REPS: higher estimated 1RM.
 * - BODYWEIGHT_REPS / DURATION: more reps / longer time, then more added weight.
 * - ASSISTED_BODYWEIGHT: more reps, then *less* assistance.
 * - WEIGHT_DISTANCE: heavier load, then longer distance.
 * - TIME_DISTANCE: longer distance, then faster (less time) for the same distance - or, with no
 *   distance logged, longer time.
 */
export function compareSets(a: SetMeasurement, b: SetMeasurement, type: TrackingType): number {
  switch (type) {
    case "WEIGHT_REPS":
      return estimateOneRepMax(a.weight, a.reps) - estimateOneRepMax(b.weight, b.reps);
    case "BODYWEIGHT_REPS":
    case "DURATION":
      return amountOf(a, type) - amountOf(b, type) || a.weight - b.weight;
    case "ASSISTED_BODYWEIGHT":
      return amountOf(a, type) - amountOf(b, type) || b.weight - a.weight;
    case "WEIGHT_DISTANCE":
      return a.weight - b.weight || amountOf(a, type) - amountOf(b, type);
    case "TIME_DISTANCE": {
      const distanceA = a.distanceMeters ?? 0;
      const distanceB = b.distanceMeters ?? 0;
      if (distanceA !== distanceB) return distanceA - distanceB;
      const timeA = a.durationSeconds ?? 0;
      const timeB = b.durationSeconds ?? 0;
      return distanceA > 0 ? timeB - timeA : timeA - timeB;
    }
  }
}

export function bestSetOf<T extends SetMeasurement>(sets: readonly T[], type: TrackingType): T | null {
  if (sets.length === 0) return null;
  return sets.reduce((best, set) => (compareSets(set, best, type) > 0 ? set : best));
}

/**
 * Tonnage (kg x reps) this set contributes. Only real external load counts: full weight for
 * WEIGHT_REPS, added weight for BODYWEIGHT_REPS. Assistance, holds, carries, and cardio add
 * nothing - multiplying kg by seconds or meters wouldn't be comparable with lifting volume.
 */
export function setVolume(set: SetMeasurement, type: TrackingType): number {
  if (type === "WEIGHT_REPS" || type === "BODYWEIGHT_REPS") return set.weight * set.reps;
  return 0;
}

/** Total tonnage for a group of exercises, each with its own tracking type. */
export function volumeOfExercises(
  exercises: readonly { trackingType: TrackingType; setLogs: readonly SetMeasurement[] }[]
): number {
  return exercises.reduce(
    (total, exercise) => total + exercise.setLogs.reduce((sum, set) => sum + setVolume(set, exercise.trackingType), 0),
    0
  );
}

/** The value progress charts plot per session - see PROGRESS_METRIC_LABELS for its unit. */
export function progressMetric(set: SetMeasurement, type: TrackingType): number {
  switch (type) {
    case "WEIGHT_REPS":
      return estimateOneRepMax(set.weight, set.reps);
    case "WEIGHT_DISTANCE":
      return set.weight;
    case "TIME_DISTANCE":
      return (set.distanceMeters ?? 0) / 1000;
    default:
      return amountOf(set, type);
  }
}

export const PROGRESS_METRIC_LABELS: Record<TrackingType, { label: string; unit: string }> = {
  WEIGHT_REPS: { label: "Est. 1RM", unit: "kg" },
  BODYWEIGHT_REPS: { label: "Best reps", unit: "reps" },
  ASSISTED_BODYWEIGHT: { label: "Best reps", unit: "reps" },
  DURATION: { label: "Longest time", unit: "s" },
  WEIGHT_DISTANCE: { label: "Heaviest load", unit: "kg" },
  TIME_DISTANCE: { label: "Longest distance", unit: "km" },
};
