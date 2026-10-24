import { prisma } from "@/lib/prisma";

export interface PreviousPerformance {
  performedAt: Date;
  sets: {
    setNumber: number;
    weight: number;
    reps: number;
    durationSeconds: number | null;
    distanceMeters: number | null;
  }[];
}

export async function getPreviousPerformance(
  userId: string,
  exerciseId: string,
  excludeSessionId?: string
): Promise<PreviousPerformance | null> {
  const lastSessionExercise = await prisma.sessionExercise.findFirst({
    where: {
      exerciseId,
      // An exercise skipped in a session (no sets logged) isn't a performance to compare against.
      setLogs: { some: {} },
      session: {
        userId,
        status: "COMPLETED",
        ...(excludeSessionId ? { id: { not: excludeSessionId } } : {}),
      },
    },
    orderBy: { session: { completedAt: "desc" } },
    include: {
      session: { select: { completedAt: true } },
      setLogs: { orderBy: { setNumber: "asc" } },
    },
  });

  if (!lastSessionExercise || !lastSessionExercise.session.completedAt) return null;

  return {
    performedAt: lastSessionExercise.session.completedAt,
    sets: lastSessionExercise.setLogs.map((s) => ({
      setNumber: s.setNumber,
      weight: s.weight,
      reps: s.reps,
      durationSeconds: s.durationSeconds,
      distanceMeters: s.distanceMeters,
    })),
  };
}
