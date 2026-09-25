import { prisma } from "@/lib/prisma";

export interface UnseenPersonalRecord {
  id: string;
  exerciseName: string;
  weight: number;
  reps: number;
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
    include: { exercise: { select: { name: true } } },
    orderBy: { achievedAt: "asc" },
  });

  return records.map((record) => ({
    id: record.id,
    exerciseName: record.exercise.name,
    weight: record.weight,
    reps: record.reps,
  }));
}
