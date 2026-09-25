import { startOfWeek, subWeeks, format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { calculateVolume } from "./calculations";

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
    weight: number;
    reps: number;
    estimated1RM: number;
    achievedAt: Date;
  }[];
}

const WEEKS_TO_SHOW = 8;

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
      include: { exercises: { include: { setLogs: true } } },
    }),
    prisma.workoutSession.findMany({
      where: { userId, status: "COMPLETED" },
      include: { exercises: { include: { setLogs: true } } },
    }),
    prisma.personalRecord.findMany({
      where: { userId },
      orderBy: { achievedAt: "desc" },
      take: 5,
      include: { exercise: { select: { name: true, slug: true } } },
    }),
  ]);

  const totalVolumeAllTime = calculateVolume(allSessions.flatMap((s) => s.exercises.flatMap((e) => e.setLogs)));

  const weeklyPoints: WeeklyPoint[] = Array.from({ length: WEEKS_TO_SHOW }, (_, i) => {
    const weekStart = startOfWeek(subWeeks(now, WEEKS_TO_SHOW - 1 - i), { weekStartsOn: 1 });
    const weekEnd = subWeeks(weekStart, -1);
    const sessionsThisWeek = sessionsInRange.filter(
      (s) => s.completedAt && s.completedAt >= weekStart && s.completedAt < weekEnd
    );
    return {
      weekLabel: format(weekStart, "d MMM"),
      volume: Math.round(calculateVolume(sessionsThisWeek.flatMap((s) => s.exercises.flatMap((e) => e.setLogs)))),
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
      weight: pr.weight,
      reps: pr.reps,
      estimated1RM: Math.round(pr.estimated1RM * 10) / 10,
      achievedAt: pr.achievedAt,
    })),
  };
}
