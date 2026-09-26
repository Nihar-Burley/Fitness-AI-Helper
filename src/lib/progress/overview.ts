import { startOfWeek, subWeeks, format } from "date-fns";
import { prisma } from "@/lib/prisma";
import type { TrackingType } from "@prisma/client";
import { volumeOfExercises } from "@/lib/exercises/trackingType";

export interface WeeklyPoint {
  weekLabel: string;
  volume: number;
  workouts: number;
}

export interface ProgressOverview {
  completedWorkouts: number;
  workoutsLast30Days: number;
  totalVolumeAllTime: number;
  weeklyPoints: WeeklyPoint[];
  recentPrs: {
    id: string;
    exerciseName: string;
    exerciseSlug: string;
    trackingType: TrackingType;
    weight: number;
    reps: number;
    durationSeconds: number | null;
    distanceMeters: number | null;
    estimated1RM: number;
    achievedAt: Date;
  }[];
}

const WEEKS_TO_SHOW = 8;

// Volume only counts real external load, which depends on each exercise's tracking type.
const SESSION_VOLUME_INCLUDE = {
  exercises: { include: { setLogs: true, exercise: { select: { trackingType: true } } } },
} as const;

function toVolumeInput(session: {
  exercises: { setLogs: { weight: number; reps: number }[]; exercise: { trackingType: TrackingType } }[];
}) {
  return session.exercises.map((e) => ({ trackingType: e.exercise.trackingType, setLogs: e.setLogs }));
}

export async function getProgressOverview(userId: string): Promise<ProgressOverview> {
  const now = new Date();
  const rangeStart = startOfWeek(subWeeks(now, WEEKS_TO_SHOW - 1), { weekStartsOn: 1 });

  const [completedWorkouts, workoutsLast30Days, sessionsInRange, allSessions, recentPrs] = await Promise.all([
    prisma.workoutSession.count({ where: { userId, status: "COMPLETED" } }),
    prisma.workoutSession.count({
      where: { userId, status: "COMPLETED", completedAt: { gte: subWeeks(now, 4) } },
    }),
    prisma.workoutSession.findMany({
      where: { userId, status: "COMPLETED", completedAt: { gte: rangeStart } },
      include: SESSION_VOLUME_INCLUDE,
    }),
    prisma.workoutSession.findMany({
      where: { userId, status: "COMPLETED" },
      include: SESSION_VOLUME_INCLUDE,
    }),
    prisma.personalRecord.findMany({
      where: { userId },
      orderBy: { achievedAt: "desc" },
      take: 5,
      include: { exercise: { select: { name: true, slug: true, trackingType: true } } },
    }),
  ]);

  const totalVolumeAllTime = volumeOfExercises(allSessions.flatMap(toVolumeInput));

  const weeklyPoints: WeeklyPoint[] = Array.from({ length: WEEKS_TO_SHOW }, (_, i) => {
    const weekStart = startOfWeek(subWeeks(now, WEEKS_TO_SHOW - 1 - i), { weekStartsOn: 1 });
    const weekEnd = subWeeks(weekStart, -1);
    const sessionsThisWeek = sessionsInRange.filter(
      (s) => s.completedAt && s.completedAt >= weekStart && s.completedAt < weekEnd
    );
    return {
      weekLabel: format(weekStart, "d MMM"),
      volume: Math.round(volumeOfExercises(sessionsThisWeek.flatMap(toVolumeInput))),
      workouts: sessionsThisWeek.length,
    };
  });

  return {
    completedWorkouts,
    workoutsLast30Days,
    totalVolumeAllTime: Math.round(totalVolumeAllTime),
    weeklyPoints,
    recentPrs: recentPrs.map((pr) => ({
      id: pr.id,
      exerciseName: pr.exercise.name,
      exerciseSlug: pr.exercise.slug,
      trackingType: pr.exercise.trackingType,
      weight: pr.weight,
      reps: pr.reps,
      durationSeconds: pr.durationSeconds,
      distanceMeters: pr.distanceMeters,
      estimated1RM: Math.round(pr.estimated1RM * 10) / 10,
      achievedAt: pr.achievedAt,
    })),
  };
}
