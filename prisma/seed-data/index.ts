import { chestExercises } from "./chest";
import { shoulderExercises } from "./shoulders";
import { tricepsExercises } from "./triceps";
import { backExercises } from "./back";
import { bicepsExercises, forearmExercises } from "./arms";
import { coreExercises } from "./core";
import { glutesExercises, quadsExercises, hamstringsExercises, calvesExercises } from "./legs";
import { cardioExercises } from "./cardio";
import type { ExerciseSeed } from "./types";

export const allExercises: ExerciseSeed[] = [
  ...chestExercises,
  ...shoulderExercises,
  ...tricepsExercises,
  ...backExercises,
  ...bicepsExercises,
  ...forearmExercises,
  ...coreExercises,
  ...glutesExercises,
  ...quadsExercises,
  ...hamstringsExercises,
  ...calvesExercises,
  ...cardioExercises,
];

export type { ExerciseSeed };
