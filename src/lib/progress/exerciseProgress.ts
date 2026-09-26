import type { TrackingType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { bestSetOf, progressMetric, setVolume, type SetMeasurement } from "@/lib/exercises/trackingType";

export interface ExerciseProgressPoint {
  date: string;
  /** The tracking type's headline measure for that session - see PROGRESS_METRIC_LABELS. */
  value: number;
  volume: number;
}

export interface ExerciseProgress {
  trackingType: TrackingType;
  /** Best set ever, by the tracking type's own comparison (est. 1RM, most reps, longest hold...). */
  bestSet: SetMeasurement;
  /** Headline measure of the best set (est. 1RM kg, reps, seconds, or kg). */
  bestValue: number;
  /** Heaviest load used, of any set. Assistance for ASSISTED_BODYWEIGHT (so lower is better). */
  heaviestLoad: number;
  totalVolume: number;
  sessionsCount: number;
  lastPerformed: Date | null;
  history: ExerciseProgressPoint[];
  lastSessionSets: SetMeasurement[];
  lastSessionTargetRange: { min: number; max: number };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export async function getExerciseProgress(
  userId: string,
  exerciseId: string,
  trackingType: TrackingType
): Promise<ExerciseProgress | null> {
  const sessionExercises = await prisma.sessionExercise.findMany({
    where: { exerciseId, session: { userId, status: "COMPLETED" } },
    orderBy: { session: { completedAt: "asc" } },
    include: { session: { select: { completedAt: true } }, setLogs: true },
  });

  const allSets = sessionExercises.flatMap((se) => se.setLogs);
  const bestSet = bestSetOf(allSets, trackingType);
  if (!bestSet) return null;

  const history: ExerciseProgressPoint[] = [];
  for (const se of sessionExercises) {
    const sessionBest = bestSetOf(se.setLogs, trackingType);
    if (!sessionBest || !se.session.completedAt) continue;
    history.push({
      date: se.session.completedAt.toISOString(),
      value: round1(progressMetric(sessionBest, trackingType)),
      volume: Math.round(se.setLogs.reduce((sum, set) => sum + setVolume(set, trackingType), 0)),
    });
  }

  const lastSessionExercise = sessionExercises[sessionExercises.length - 1];

  return {
    trackingType,
    bestSet,
    bestValue: round1(progressMetric(bestSet, trackingType)),
    heaviestLoad: Math.max(...allSets.map((set) => set.weight)),
    totalVolume: Math.round(allSets.reduce((sum, set) => sum + setVolume(set, trackingType), 0)),
    sessionsCount: sessionExercises.length,
    lastPerformed: lastSessionExercise?.session.completedAt ?? null,
    history,
    lastSessionSets: lastSessionExercise?.setLogs ?? [],
    lastSessionTargetRange: {
      min: lastSessionExercise?.targetRepMin ?? 8,
      max: lastSessionExercise?.targetRepMax ?? 12,
    },
  };
}
