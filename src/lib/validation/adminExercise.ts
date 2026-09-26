import { z } from "zod";

const muscleEnum = z.enum([
  "CHEST", "LATS", "UPPER_BACK", "TRAPS", "FRONT_DELTS", "SIDE_DELTS", "REAR_DELTS",
  "BICEPS", "TRICEPS", "FOREARMS", "ABS_CORE", "GLUTES", "QUADS", "HAMSTRINGS", "CALVES",
]);
const equipmentEnum = z.enum([
  "BARBELL", "DUMBBELL", "CABLE", "MACHINE", "SMITH_MACHINE", "BODYWEIGHT", "RESISTANCE_BAND", "BENCH", "KETTLEBELL", "EZ_BAR", "TRAP_BAR", "SUSPENSION_TRAINER", "OTHER",
]);

export const adminExerciseSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(1000),
  primaryMuscle: muscleEnum,
  secondaryMuscles: z.array(muscleEnum).default([]),
  splitCategory: z.enum(["PUSH", "PULL", "LEGS", "OTHER"]),
  movementPattern: z.enum([
    "HORIZONTAL_PUSH", "VERTICAL_PUSH", "HORIZONTAL_PULL", "VERTICAL_PULL",
    "SQUAT", "HIP_HINGE", "CARRY", "ISOLATION", "CORE", "MOBILITY", "CARDIO",
  ]),
  category: z.enum(["STRENGTH", "MOBILITY", "CARDIO"]).default("STRENGTH"),
  equipment: z.array(equipmentEnum).min(1),
  trackingType: z
    .enum(["WEIGHT_REPS", "BODYWEIGHT_REPS", "ASSISTED_BODYWEIGHT", "DURATION", "WEIGHT_DISTANCE", "TIME_DISTANCE"])
    .default("WEIGHT_REPS"),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  quickCue: z.string().trim().min(1).max(200),
  setupSteps: z.array(z.string().trim().min(1)).min(1),
  executionSteps: z.array(z.string().trim().min(1)).min(1),
  breathing: z.string().trim().min(1).max(300),
  commonMistakes: z.array(z.string().trim().min(1)).default([]),
  safetyNotes: z.array(z.string().trim().min(1)).default([]),
  bestFor: z.string().trim().max(200).nullable().optional(),
  whyUseIt: z.array(z.string().trim().min(1)).default([]),
  programmingContext: z.string().trim().max(200).nullable().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  // Externally-hosted (licensed) illustration image, stored as an ExerciseMedia row rather
  // than an Exercise column - "" clears/removes the illustration, omitted leaves it untouched.
  muscleIllustrationUrl: z.union([z.string().trim().url(), z.literal("")]).optional(),
});

export type AdminExerciseInput = z.infer<typeof adminExerciseSchema>;
