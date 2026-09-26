import type { TrackingType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { bestSetOf } from "@/lib/exercises/trackingType";

/** The best set the user has ever logged for an exercise, across all sessions, by the exercise's
 * tracking type (highest est. 1RM, most reps, longest hold, heaviest carry). */
export async function getAllTimeBestSet(userId: string, exerciseId: string, trackingType: TrackingType) {
  const setLogs = await prisma.setLog.findMany({
    where: {
      sessionExercise: {
        exerciseId,
        session: { userId },
      },
    },
    select: { weight: true, reps: true, durationSeconds: true, distanceMeters: true },
  });

  return bestSetOf(setLogs, trackingType);
}
