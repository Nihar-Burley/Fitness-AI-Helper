import { z } from "zod";

// The target range is in the exercise's tracking unit (reps, seconds, or meters - see
// TRACKING_FIELDS), so the cap covers the largest of them; the builder UI enforces per-type limits.
export const TARGET_AMOUNT_MAX = 5000;

const scheduledWeekdaysSchema = z
  .array(z.number().int().min(0).max(6))
  .max(7)
  .transform((days) => Array.from(new Set(days)).sort((a, b) => a - b));

export const createWorkoutSchema = z.object({
  name: z.string().trim().min(1, "Workout name is required").max(100),
  description: z.string().trim().max(500).optional(),
  dayLabel: z.string().trim().max(50).optional(),
  scheduledWeekdays: scheduledWeekdaysSchema.optional(),
});

export const updateWorkoutSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  dayLabel: z.string().trim().max(50).nullable().optional(),
  scheduledWeekdays: scheduledWeekdaysSchema.optional(),
});

export const addWorkoutExerciseSchema = z.object({
  exerciseId: z.string().min(1),
  targetSets: z.number().int().min(1).max(20).optional(),
  // Omitted sets/targets/rest default per the exercise's tracking type and category
  // (defaultPrescription), so a plank starts at 30-45 seconds and a treadmill at 20-30 minutes.
  targetRepMin: z.number().int().min(1).max(TARGET_AMOUNT_MAX).optional(),
  targetRepMax: z.number().int().min(1).max(TARGET_AMOUNT_MAX).optional(),
  targetWeight: z.number().min(0).max(2000).nullable().optional(),
  restSeconds: z.number().int().min(0).max(900).optional(),
  notes: z.string().trim().max(300).nullable().optional(),
});

export const updateWorkoutExerciseSchema = z.object({
  targetSets: z.number().int().min(1).max(20).optional(),
  targetRepMin: z.number().int().min(1).max(TARGET_AMOUNT_MAX).optional(),
  targetRepMax: z.number().int().min(1).max(TARGET_AMOUNT_MAX).optional(),
  targetWeight: z.number().min(0).max(2000).nullable().optional(),
  restSeconds: z.number().int().min(0).max(900).optional(),
  notes: z.string().trim().max(300).nullable().optional(),
  exerciseId: z.string().min(1).optional(),
});

export const reorderWorkoutExercisesSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export type CreateWorkoutInput = z.infer<typeof createWorkoutSchema>;
export type UpdateWorkoutInput = z.infer<typeof updateWorkoutSchema>;
export type AddWorkoutExerciseInput = z.infer<typeof addWorkoutExerciseSchema>;
export type UpdateWorkoutExerciseInput = z.infer<typeof updateWorkoutExerciseSchema>;
