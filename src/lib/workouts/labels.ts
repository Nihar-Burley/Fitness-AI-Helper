import type { TrackingType } from "@prisma/client";
import { TRACKING_FIELDS } from "@/lib/exercises/trackingType";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";

/** Plain-text labels for workouts, safe to use on the server and in the browser (no database). */

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** Monday-first display order, matching the weekday pickers. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** "Every Mon", "Every Mon and Thu", "Every Mon, Wed and Fri", "Every day"; null when not repeating. */
export function repeatLabel(weekdays: number[]): string | null {
  const days = WEEK_ORDER.filter((d) => weekdays.includes(d));
  if (days.length === 0) return null;
  if (days.length === 7) return "Every day";
  const names = days.map((d) => WEEKDAY_SHORT[d]);
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `Every ${list}`;
}

/** "5 exercises · 15 sets · about 22 min", or "No exercises yet". */
export function builderSummary(exercises: { targetSets: number; restSeconds: number }[]): string {
  if (exercises.length === 0) return "No exercises yet";
  const sets = exercises.reduce((sum, e) => sum + e.targetSets, 0);
  return `${exercises.length} ${exercises.length === 1 ? "exercise" : "exercises"} · ${sets} ${sets === 1 ? "set" : "sets"} · about ${estimateWorkoutMinutes(exercises)} min`;
}

const AMOUNT_WORD = { reps: "reps", sec: "sec", m: "m", min: "min" } as const;

/** "8–12 reps", "30–45 sec", "20–30 min", plus " · 60 kg" when a target weight is set. */
export function targetLabel(e: {
  targetRepMin: number;
  targetRepMax: number;
  targetWeight: number | null;
  trackingType: TrackingType;
}): string {
  const fields = TRACKING_FIELDS[e.trackingType];
  const range = e.targetRepMin === e.targetRepMax ? `${e.targetRepMin}` : `${e.targetRepMin}–${e.targetRepMax}`;
  const weight = e.targetWeight && fields.loadField === "weight" ? ` · ${e.targetWeight} kg` : "";
  return `${range} ${AMOUNT_WORD[fields.amountUnit]}${weight}`;
}

/** "Rest 90 s between sets", "Rest 2 min between sets", "No rest between sets". */
export function restLabel(seconds: number): string {
  if (seconds <= 0) return "No rest between sets";
  if (seconds >= 60 && seconds % 60 === 0) return `Rest ${seconds / 60} min between sets`;
  return `Rest ${seconds} s between sets`;
}
