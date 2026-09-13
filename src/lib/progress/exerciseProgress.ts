import { prisma } from "@/lib/prisma";
import { calculateVolume, estimateOneRepMax } from "./calculations";

export interface ExerciseProgressPoint {
  date: string;
  estimated1RM: number;
  volume: number;
}

export interface ExerciseProgress {
  bestWeight: number;
  bestReps: number;
  bestEstimated1RM: number;
  totalVolume: number;
  sessionsCount: number;
  lastPerformed: Date | null;
  history: ExerciseProgressPoint[];
  lastSessionSets: { weight: number; reps: number }[];
  lastSessionRepRange: { min: number; max: number };
}

export async function getExerciseProgress(userId: string, exerciseId: string): Promise<ExerciseProgress | null> {
  const sessionExercises = await prisma.sessionExercise.findMany({
    where: { exerciseId, session: { userId, status: "COMPLETED" } },
    orderBy: { session: { completedAt: "asc" } },
    include: { session: { select: { completedAt: true } }, setLogs: true },
  });

  if (sessionExercises.length === 0) return null;

  let bestWeight = 0;
  let bestReps = 0;
  let bestEstimated1RM = 0;
  const history: ExerciseProgressPoint[] = [];

  for (const se of sessionExercises) {
    if (se.setLogs.length === 0 || !se.session.completedAt) continue;

    const sessionBest = se.setLogs.reduce((best, s) =>
      estimateOneRepMax(s.weight, s.reps) > estimateOneRepMax(best.weight, best.reps) ? s : best
    );

    const sessionEst1RM = estimateOneRepMax(sessionBest.weight, sessionBest.reps);
    if (sessionBest.weight > bestWeight) bestWeight = sessionBest.weight;
    if (sessionBest.reps > bestReps) bestReps = sessionBest.reps;
    if (sessionEst1RM > bestEstimated1RM) bestEstimated1RM = sessionEst1RM;

    history.push({
      date: se.session.completedAt.toISOString(),
      estimated1RM: Math.round(sessionEst1RM * 10) / 10,
      volume: Math.round(calculateVolume(se.setLogs)),
    });
  }

  const totalVolume = calculateVolume(sessionExercises.flatMap((se) => se.setLogs));
  const lastSessionExercise = sessionExercises[sessionExercises.length - 1];
  const lastPerformed = lastSessionExercise?.session.completedAt ?? null;

  return {
    bestWeight,
    bestReps,
    bestEstimated1RM: Math.round(bestEstimated1RM * 10) / 10,
    totalVolume: Math.round(totalVolume),
    sessionsCount: sessionExercises.length,
    lastPerformed,
    history,
    lastSessionSets: lastSessionExercise?.setLogs.map((s) => ({ weight: s.weight, reps: s.reps })) ?? [],
    lastSessionRepRange: {
      min: lastSessionExercise?.targetRepMin ?? 8,
      max: lastSessionExercise?.targetRepMax ?? 12,
    },
  };
}
