import type { TrackingType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface UnseenPersonalRecord {
  id: string;
  exerciseName: string;
  trackingType: TrackingType;
  weight: number;
  reps: number;
  durationSeconds: number | null;
  distanceMeters: number | null;
}

/** Personal records achieved in this session that the user hasn't been shown a celebration
 * for yet (`seenAt` still null) - oldest first, so multiple PRs in one session queue in the
 * order they were actually achieved. */
export async function getUnseenSessionPersonalRecords(
  userId: string,
  sessionId: string
): Promise<UnseenPersonalRecord[]> {
  const records = await prisma.personalRecord.findMany({
    where: {
      userId,
      seenAt: null,
      setLog: { sessionExercise: { workoutSessionId: sessionId } },
    },
    include: { exercise: { select: { name: true, trackingType: true } } },
    orderBy: { achievedAt: "asc" },
  });

  return records.map((record) => ({
    id: record.id,
    exerciseName: record.exercise.name,
    trackingType: record.exercise.trackingType,
    weight: record.weight,
    reps: record.reps,
    durationSeconds: record.durationSeconds,
    distanceMeters: record.distanceMeters,
  }));
}
