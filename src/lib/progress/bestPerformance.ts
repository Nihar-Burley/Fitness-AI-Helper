import { prisma } from "@/lib/prisma";
import { estimateOneRepMax } from "./calculations";

/** The best (highest estimated-1RM) set the user has ever logged for an exercise, across all sessions. */
export async function getAllTimeBestSet(userId: string, exerciseId: string) {
  const setLogs = await prisma.setLog.findMany({
    where: {
      sessionExercise: {
        exerciseId,
        session: { userId },
      },
    },
    select: { weight: true, reps: true },
  });

  if (setLogs.length === 0) return null;

  return setLogs.reduce((best, set) =>
    estimateOneRepMax(set.weight, set.reps) > estimateOneRepMax(best.weight, best.reps) ? set : best
  );
}
