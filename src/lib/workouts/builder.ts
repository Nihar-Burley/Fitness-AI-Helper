import { format, isSameYear } from "date-fns";
import type { MuscleGroup, TrackingType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { EQUIPMENT_LABELS, DIFFICULTY_LABELS, MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
import { bestSetOf, formatSet } from "@/lib/exercises/trackingType";
import { getAlgorithmicSubstitutes } from "@/lib/exercises/queries";
import { getPreviousPerformance } from "@/lib/progress/previousPerformance";
import { workoutOrigin } from "@/lib/workouts/templates";

/** One exercise row of the workout builder (redesign round 5, design C). */
export interface BuilderExercise {
  /** WorkoutExercise id. */
  id: string;
  exerciseId: string;
  name: string;
  slug: string;
  muscle: string;
  trackingType: TrackingType;
  imageUrl: string | null;
  targetSets: number;
  targetRepMin: number;
  targetRepMax: number;
  targetWeight: number | null;
  restSeconds: number;
  notes: string | null;
  /** "52.5 kg × 12 · 27 Sep" from the last completed session, null when never done. */
  lastTime: string | null;
}

export interface BuilderWorkout {
  id: string;
  name: string;
  description: string | null;
  scheduledWeekdays: number[];
  /** "Your own" or "From Beginner Full Body". */
  originLabel: string;
  /** "Day 1": shown when the workout has no repeat days. */
  dayLabel: string | null;
  exercises: BuilderExercise[];
}

export interface Alternative {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  /** "Barbell · Intermediate". */
  meta: string;
}

const EXERCISE_SELECT = {
  id: true,
  name: true,
  slug: true,
  primaryMuscle: true,
  trackingType: true,
  media: { where: { source: "REPDB" }, select: { url: true }, take: 1 },
} as const;

function shortDate(date: Date, now: Date) {
  return format(date, isSameYear(date, now) ? "d MMM" : "d MMM yyyy");
}

async function lastTimeFor(userId: string, exerciseId: string, type: TrackingType, now: Date) {
  const previous = await getPreviousPerformance(userId, exerciseId);
  const best = previous ? bestSetOf(previous.sets, type) : null;
  if (!previous || !best) return null;
  return `${formatSet(best, type)} · ${shortDate(previous.performedAt, now)}`;
}

/** Everything the builder shows for a workout the user owns; null when it isn't theirs or doesn't exist. */
export async function getBuilderData(userId: string, workoutId: string, now = new Date()): Promise<BuilderWorkout | null> {
  const workout = await prisma.workout.findUnique({
    where: { id: workoutId },
    select: {
      id: true,
      userId: true,
      name: true,
      description: true,
      dayLabel: true,
      scheduledWeekdays: true,
      sourceTemplateId: true,
      exercises: {
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          targetSets: true,
          targetRepMin: true,
          targetRepMax: true,
          targetWeight: true,
          restSeconds: true,
          notes: true,
          exercise: { select: EXERCISE_SELECT },
        },
      },
    },
  });
  if (!workout || workout.userId !== userId) return null;

  // The same exercise can appear twice in a workout; look each one up once.
  const uniqueExercises = new Map(workout.exercises.map((we) => [we.exercise.id, we.exercise]));
  const lastTimes = new Map(
    await Promise.all(
      Array.from(uniqueExercises.values()).map(
        async (e) => [e.id, await lastTimeFor(userId, e.id, e.trackingType, now)] as const
      )
    )
  );

  const origin = workoutOrigin(workout.sourceTemplateId);
  return {
    id: workout.id,
    name: workout.name,
    description: workout.description,
    scheduledWeekdays: workout.scheduledWeekdays,
    originLabel: origin.kind === "custom" ? "Your own" : `From ${origin.templateName}`,
    dayLabel: workout.dayLabel?.trim() || null,
    exercises: workout.exercises.map((we) => ({
      id: we.id,
      exerciseId: we.exercise.id,
      name: we.exercise.name,
      slug: we.exercise.slug,
      muscle: MUSCLE_LABELS[we.exercise.primaryMuscle as MuscleGroup],
      trackingType: we.exercise.trackingType,
      imageUrl: we.exercise.media[0]?.url ?? null,
      targetSets: we.targetSets,
      targetRepMin: we.targetRepMin,
      targetRepMax: we.targetRepMax,
      targetWeight: we.targetWeight,
      restSeconds: we.restSeconds,
      notes: we.notes,
      lastTime: lastTimes.get(we.exercise.id) ?? null,
    })),
  };
}

/** Up to three swaps for an exercise: curated ones first, else same muscle and movement or different kit. */
export async function getAlternatives(exerciseId: string, limit = 3): Promise<Alternative[]> {
  const curated = await prisma.exerciseSubstitute.findMany({
    where: { fromExerciseId: exerciseId, toExercise: { status: "PUBLISHED" } },
    select: {
      toExercise: {
        select: { id: true, name: true, slug: true, equipment: true, difficulty: true, media: { where: { source: "REPDB" }, select: { url: true }, take: 1 } },
      },
    },
    take: limit,
  });
  const rows = curated.length > 0 ? curated.map((c) => c.toExercise) : await getAlgorithmicSubstitutes(exerciseId, limit);
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    imageUrl: r.media[0]?.url ?? null,
    meta: `${EQUIPMENT_LABELS[r.equipment[0] ?? "OTHER"]} · ${DIFFICULTY_LABELS[r.difficulty]}`,
  }));
}
