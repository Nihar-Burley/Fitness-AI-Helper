import { differenceInCalendarDays, format, isSameYear } from "date-fns";
import { prisma } from "@/lib/prisma";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { workoutOrigin } from "@/lib/workouts/templates";
import { repeatLabel } from "@/lib/workouts/labels";

type WorkoutOrigin = ReturnType<typeof workoutOrigin>;

/** Pictures shown on a workout card: the first exercises, in workout order. */
export const CARD_PICTURES = 4;

export interface WorkoutCardData {
  id: string;
  name: string;
  exerciseCount: number;
  minutes: number;
  origin: WorkoutOrigin;
  /** Image URL per exercise (first CARD_PICTURES), null when an exercise has no picture. */
  pictures: (string | null)[];
  /** "Every Mon · Done today", "Day 1 · Done 19 Sep", "Never done". */
  meta: string;
}

export { repeatLabel };

/** "Done today", "Done yesterday", "Done 19 Sep" (year added when it isn't this year), "Never done". */
export function lastDoneLabel(lastDoneAt: Date | null, now: Date): string {
  if (!lastDoneAt) return "Never done";
  const days = differenceInCalendarDays(now, lastDoneAt);
  if (days <= 0) return "Done today";
  if (days === 1) return "Done yesterday";
  return `Done ${format(lastDoneAt, isSameYear(lastDoneAt, now) ? "d MMM" : "d MMM yyyy")}`;
}

/** The card's second line: when it repeats (or its day label), then when it was last done. */
export function workoutMetaLine(
  workout: { scheduledWeekdays: number[]; dayLabel: string | null; lastDoneAt: Date | null },
  now: Date
): string {
  const when = repeatLabel(workout.scheduledWeekdays) ?? (workout.dayLabel?.trim() || null);
  return [when, lastDoneLabel(workout.lastDoneAt, now)].filter(Boolean).join(" · ");
}

/** The signed-in user's active (not archived) workouts for the Workouts page, newest edit first. */
export async function getWorkoutCards(userId: string, now = new Date()): Promise<WorkoutCardData[]> {
  const [workouts, lastDone] = await Promise.all([
    prisma.workout.findMany({
      where: { userId, archivedAt: null },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        dayLabel: true,
        scheduledWeekdays: true,
        sourceTemplateId: true,
        exercises: {
          orderBy: { orderIndex: "asc" },
          select: {
            targetSets: true,
            restSeconds: true,
            exercise: { select: { media: { where: { source: "REPDB" }, select: { url: true }, take: 1 } } },
          },
        },
      },
    }),
    prisma.workoutSession.groupBy({
      by: ["workoutId"],
      where: { userId, completedAt: { not: null } },
      _max: { completedAt: true },
    }),
  ]);

  const lastDoneByWorkout = new Map(lastDone.map((row) => [row.workoutId, row._max.completedAt]));

  return workouts.map((workout) => ({
    id: workout.id,
    name: workout.name,
    exerciseCount: workout.exercises.length,
    minutes: estimateWorkoutMinutes(workout.exercises),
    origin: workoutOrigin(workout.sourceTemplateId),
    pictures: workout.exercises.slice(0, CARD_PICTURES).map((e) => e.exercise.media[0]?.url ?? null),
    meta: workoutMetaLine(
      {
        scheduledWeekdays: workout.scheduledWeekdays,
        dayLabel: workout.dayLabel,
        lastDoneAt: lastDoneByWorkout.get(workout.id) ?? null,
      },
      now
    ),
  }));
}
