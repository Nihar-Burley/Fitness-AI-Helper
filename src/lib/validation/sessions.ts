import { z } from "zod";

export const startSessionSchema = z.object({
  clientId: z.string().min(1).max(100).optional(),
});

export const logSetSchema = z.object({
  sessionExerciseId: z.string().min(1),
  setNumber: z.number().int().min(1).max(50),
  weight: z.number().min(0).max(2000),
  reps: z.number().int().min(0).max(200),
  // Set for DURATION / WEIGHT_DISTANCE exercises (see Exercise.trackingType); the route checks the
  // exercise's type requires them.
  durationSeconds: z.number().int().min(0).max(86400).nullable().optional(),
  distanceMeters: z.number().min(0).max(100000).nullable().optional(),
  rpe: z.number().min(0).max(10).nullable().optional(),
  notes: z.string().trim().max(300).nullable().optional(),
  completedAt: z.string().datetime().optional(),
  clientId: z.string().min(1).max(100).optional(),
});

export const updateSetSchema = z.object({
  weight: z.number().min(0).max(2000).optional(),
  reps: z.number().int().min(0).max(200).optional(),
  durationSeconds: z.number().int().min(0).max(86400).nullable().optional(),
  distanceMeters: z.number().min(0).max(100000).nullable().optional(),
  rpe: z.number().min(0).max(10).nullable().optional(),
  notes: z.string().trim().max(300).nullable().optional(),
});

export const completeSessionSchema = z.object({
  notes: z.string().trim().max(1000).nullable().optional(),
});

export type LogSetInput = z.infer<typeof logSetSchema>;
export type UpdateSetInput = z.infer<typeof updateSetSchema>;
