import { addDays, differenceInCalendarDays, isSameDay, startOfDay, startOfWeek, subDays, subWeeks, format } from "date-fns";
import type { MuscleGroup, TrackingType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { QUICK_MUSCLE_CATEGORIES, MUSCLE_LABELS, EQUIPMENT_LABELS } from "@/lib/exercises/taxonomy";
import { formatSet, formatTarget, volumeOfExercises } from "@/lib/exercises/trackingType";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { getActiveSession, type ActiveSessionSummary } from "@/lib/workouts/unfinishedSessions";

/**
 * Everything the signed-in Home shows (PRD section 24), from real data only. Numbers the user
 * hasn't earned yet (no sessions, no records) come back as zero/empty so the page can show an
 * empty state instead of a made-up figure.
 */

const WEEKS_OF_VOLUME = 8;
const RECENT_EXERCISE_LIMIT = 8;
const RECENT_PR_LIMIT = 3;

export type FeaturedReason = "today" | "next" | "recent" | "latest";

export interface FeaturedWorkout {
  id: string;
  name: string;
  reason: FeaturedReason;
  /** Weekday the workout is next scheduled on, for reason "next". */
  nextDate: Date | null;
  /** A session of this workout was already completed today. */
  doneToday: boolean;
  exerciseCount: number;
  setCount: number;
  minutes: number;
  exercises: { id: string; name: string; slug: string; imageUrl: string | null; target: string }[];
}

export interface WeekDay {
  date: Date;
  isToday: boolean;
  isFuture: boolean;
  completed: number;
  planned: boolean;
}

export interface MuscleShortcut {
  label: string;
  href: string;
  count: number;
}

export interface RecentExercise {
  slug: string;
  name: string;
  imageUrl: string | null;
  detail: string;
}

export interface HomeSnapshot {
  workoutsLast30Days: number;
  volumeLast30Days: number;
  prsLast30Days: number;
  weeklyVolume: { label: string; volume: number; isCurrent: boolean }[];
  recentPrs: { id: string; exerciseName: string; exerciseSlug: string; value: string; achievedAt: Date }[];
}

export interface HomeDashboard {
  firstName: string | null;
  activeSession: ActiveSessionSummary | null;
  featured: FeaturedWorkout | null;
  week: WeekDay[];
  plannedThisWeek: number;
  doneThisWeek: number;
  muscles: MuscleShortcut[];
  totalExercises: number;
  recentExercises: RecentExercise[];
  snapshot: HomeSnapshot;
}

function muscleHref(muscles: MuscleGroup[]) {
  const sp = new URLSearchParams();
  muscles.forEach((m) => sp.append("muscle", m));
  return `/exercises?${sp.toString()}`;
}

/** The six quick muscle categories with live published-exercise counts, plus the catalog total. */
export async function getMuscleShortcuts(): Promise<{ muscles: MuscleShortcut[]; totalExercises: number }> {
  const counts = await prisma.exercise.groupBy({ by: ["primaryMuscle"], where: { status: "PUBLISHED" }, _count: { _all: true } });
  const byMuscle = new Map(counts.map((m) => [m.primaryMuscle, m._count._all]));
  return {
    muscles: QUICK_MUSCLE_CATEGORIES.map((c) => ({
      label: c.label,
      href: muscleHref(c.muscles),
      count: c.muscles.reduce((sum, m) => sum + (byMuscle.get(m) ?? 0), 0),
    })),
    totalExercises: counts.reduce((sum, m) => sum + m._count._all, 0),
  };
}

/** Days from `from` until the next weekday in `weekdays` (1..7, never today). */
function daysUntilNext(weekdays: number[], from: Date): number | null {
  for (let offset = 1; offset <= 7; offset++) {
    if (weekdays.includes(addDays(from, offset).getDay())) return offset;
  }
  return null;
}

export async function getHomeDashboard(userId: string, now = new Date()): Promise<HomeDashboard> {
  const today = startOfDay(now);
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const thirtyDaysAgo = subDays(now, 30);
  const volumeRangeStart = startOfWeek(subWeeks(now, WEEKS_OF_VOLUME - 1), { weekStartsOn: 1 });

  const [user, activeSession, workouts, lastSession, { muscles, totalExercises }, recentSessionExercises, sessionsInRange, prsLast30Days, recentPrs] =
    await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { name: true } }),
      getActiveSession(userId),
      prisma.workout.findMany({
        where: { userId, archivedAt: null },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          name: true,
          scheduledWeekdays: true,
          updatedAt: true,
          exercises: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              targetSets: true,
              targetRepMin: true,
              targetRepMax: true,
              targetWeight: true,
              restSeconds: true,
              exercise: {
                select: {
                  name: true,
                  slug: true,
                  trackingType: true,
                  media: { where: { source: "REPDB" }, select: { url: true }, take: 1 },
                },
              },
            },
          },
        },
      }),
      prisma.workoutSession.findFirst({
        where: { userId, status: "COMPLETED", workoutId: { not: null } },
        orderBy: { completedAt: "desc" },
        select: { workoutId: true },
      }),
      getMuscleShortcuts(),
      prisma.sessionExercise.findMany({
        where: { session: { userId, status: { in: ["COMPLETED", "IN_PROGRESS"] } }, setLogs: { some: {} } },
        orderBy: { session: { startedAt: "desc" } },
        take: 40,
        select: {
          exercise: {
            select: {
              id: true,
              slug: true,
              name: true,
              primaryMuscle: true,
              equipment: true,
              media: { where: { source: "REPDB" }, select: { url: true }, take: 1 },
            },
          },
        },
      }),
      prisma.workoutSession.findMany({
        where: { userId, status: "COMPLETED", completedAt: { gte: volumeRangeStart < thirtyDaysAgo ? volumeRangeStart : thirtyDaysAgo } },
        select: {
          workoutId: true,
          completedAt: true,
          exercises: { select: { setLogs: true, exercise: { select: { trackingType: true } } } },
        },
      }),
      prisma.personalRecord.count({ where: { userId, achievedAt: { gte: thirtyDaysAgo } } }),
      prisma.personalRecord.findMany({
        where: { userId },
        orderBy: { achievedAt: "desc" },
        take: RECENT_PR_LIMIT,
        include: { exercise: { select: { name: true, slug: true, trackingType: true } } },
      }),
    ]);

  const sessionVolume = (s: (typeof sessionsInRange)[number]) =>
    volumeOfExercises(s.exercises.map((e) => ({ trackingType: e.exercise.trackingType as TrackingType, setLogs: e.setLogs })));

  // ---- Featured workout: scheduled today, else the next scheduled one, else the last one done.
  const plannedWeekdays = new Set(workouts.flatMap((w) => w.scheduledWeekdays));
  let featuredSource: { workout: (typeof workouts)[number]; reason: FeaturedReason; nextDate: Date | null } | null = null;

  const scheduledToday = workouts.find((w) => w.scheduledWeekdays.includes(now.getDay()));
  if (scheduledToday) {
    featuredSource = { workout: scheduledToday, reason: "today", nextDate: null };
  } else {
    const upcoming = workouts
      .map((w) => ({ w, days: daysUntilNext(w.scheduledWeekdays, today) }))
      .filter((x): x is { w: (typeof workouts)[number]; days: number } => x.days !== null)
      .sort((a, b) => a.days - b.days)[0];
    if (upcoming) {
      featuredSource = { workout: upcoming.w, reason: "next", nextDate: addDays(today, upcoming.days) };
    } else {
      const recent = workouts.find((w) => w.id === lastSession?.workoutId);
      if (recent) featuredSource = { workout: recent, reason: "recent", nextDate: null };
      else if (workouts[0]) featuredSource = { workout: workouts[0], reason: "latest", nextDate: null };
    }
  }

  let featured: FeaturedWorkout | null = null;
  if (featuredSource) {
    const { workout, reason, nextDate } = featuredSource;
    featured = {
      id: workout.id,
      name: workout.name,
      reason,
      nextDate,
      doneToday: sessionsInRange.some((s) => s.workoutId === workout.id && s.completedAt && isSameDay(s.completedAt, now)),
      exerciseCount: workout.exercises.length,
      setCount: workout.exercises.reduce((sum, e) => sum + e.targetSets, 0),
      minutes: workout.exercises.length ? estimateWorkoutMinutes(workout.exercises) : 0,
      exercises: workout.exercises.map((e) => ({
        id: e.id,
        name: e.exercise.name,
        slug: e.exercise.slug,
        imageUrl: e.exercise.media[0]?.url ?? null,
        target: formatTarget(e, e.exercise.trackingType),
      })),
    };
  }

  // ---- This week, Monday first.
  const week: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    return {
      date,
      isToday: isSameDay(date, now),
      isFuture: differenceInCalendarDays(date, now) > 0,
      completed: sessionsInRange.filter((s) => s.completedAt && isSameDay(s.completedAt, date)).length,
      planned: plannedWeekdays.has(date.getDay()),
    };
  });

  // ---- Recently trained exercises (most recent session first, one entry per exercise).
  const seen = new Set<string>();
  const recentExercises: RecentExercise[] = [];
  for (const { exercise } of recentSessionExercises) {
    if (seen.has(exercise.id)) continue;
    seen.add(exercise.id);
    const equipment = exercise.equipment[0];
    recentExercises.push({
      slug: exercise.slug,
      name: exercise.name,
      imageUrl: exercise.media[0]?.url ?? null,
      detail: [MUSCLE_LABELS[exercise.primaryMuscle], equipment ? EQUIPMENT_LABELS[equipment] : null].filter(Boolean).join(" · "),
    });
    if (recentExercises.length === RECENT_EXERCISE_LIMIT) break;
  }

  // ---- 30-day snapshot and weekly volume.
  const last30 = sessionsInRange.filter((s) => s.completedAt && s.completedAt >= thirtyDaysAgo);
  const weeklyVolume = Array.from({ length: WEEKS_OF_VOLUME }, (_, i) => {
    const start = startOfWeek(subWeeks(now, WEEKS_OF_VOLUME - 1 - i), { weekStartsOn: 1 });
    const end = addDays(start, 7);
    const volume = sessionsInRange
      .filter((s) => s.completedAt && s.completedAt >= start && s.completedAt < end)
      .reduce((sum, s) => sum + sessionVolume(s), 0);
    return { label: format(start, "d MMM"), volume: Math.round(volume), isCurrent: i === WEEKS_OF_VOLUME - 1 };
  });

  const firstName = user?.name?.trim().split(/\s+/)[0] ?? null;

  return {
    firstName,
    activeSession,
    featured,
    week,
    plannedThisWeek: week.filter((d) => d.planned).length,
    doneThisWeek: week.filter((d) => d.completed > 0).length,
    muscles,
    totalExercises,
    recentExercises,
    snapshot: {
      workoutsLast30Days: last30.length,
      volumeLast30Days: Math.round(last30.reduce((sum, s) => sum + sessionVolume(s), 0)),
      prsLast30Days,
      weeklyVolume,
      recentPrs: recentPrs.map((pr) => ({
        id: pr.id,
        exerciseName: pr.exercise.name,
        exerciseSlug: pr.exercise.slug,
        value: formatSet(pr, pr.exercise.trackingType),
        achievedAt: pr.achievedAt,
      })),
    },
  };
}
