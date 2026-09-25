import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  availableEquipment: z
    .array(z.enum(["BARBELL", "DUMBBELL", "CABLE", "MACHINE", "SMITH_MACHINE", "BODYWEIGHT", "RESISTANCE_BAND", "BENCH", "KETTLEBELL", "EZ_BAR", "TRAP_BAR", "SUSPENSION_TRAINER", "OTHER"]))
    .optional(),
  unitPreference: z.enum(["KG", "LB"]).optional(),
  gymModeDefault: z.boolean().optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
