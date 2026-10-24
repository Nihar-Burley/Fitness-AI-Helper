import { prisma } from "@/lib/prisma";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
import { WORKOUT_TEMPLATES } from "@/lib/workouts/templates";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { getMuscleShortcuts, type MuscleShortcut } from "@/lib/home/dashboard";

/**
 * Content for the signed-out landing page (Design A, "Show the app"). Counts, the featured
 * exercise and the plans all come from the database or the preset plan catalog.
 */

const FEATURED_SLUG = "barbell-bench-press";
// The phone preview shows the first day of this preset plan as an example "today" workout.
const PREVIEW_TEMPLATE_ID = "6-day-ppl";
const TEMPLATE_DEFAULTS = { targetSets: 3, restSeconds: 90 };

export interface LandingFeaturedExercise {
  slug: string;
  name: string;
  muscles: string[];
  quickCue: string;
  mistake: string | null;
  peakUrl: string;
  startUrl: string | null;
}

export interface LandingPlan {
  id: string;
  name: string;
  daysPerWeek: number;
  minutes: number;
}

export interface LandingPreview {
  workoutName: string;
  exerciseCount: number;
  setCount: number;
  minutes: number;
  imageUrls: string[];
}

export interface LandingData {
  exerciseCount: number;
  withPicturesCount: number;
  muscles: MuscleShortcut[];
  featured: LandingFeaturedExercise | null;
  plans: LandingPlan[];
  preview: LandingPreview | null;
}

const mediaSelect = { where: { source: "REPDB" }, select: { url: true, secondaryUrl: true }, take: 1 } as const;

export async function getLandingData(): Promise<LandingData> {
  const previewWorkout = WORKOUT_TEMPLATES.find((t) => t.id === PREVIEW_TEMPLATE_ID)?.workouts[0] ?? null;
  const previewSlugs = previewWorkout?.exercises.map((e) => e.exerciseSlug) ?? [];

  const [{ muscles, totalExercises }, withPicturesCount, featuredRow, previewRows] = await Promise.all([
    getMuscleShortcuts(),
    prisma.exercise.count({ where: { status: "PUBLISHED", media: { some: { source: "REPDB" } } } }),
    prisma.exercise
      .findFirst({
        where: { slug: FEATURED_SLUG, status: "PUBLISHED", media: { some: { source: "REPDB" } } },
        select: { slug: true, name: true, primaryMuscle: true, secondaryMuscles: true, quickCue: true, commonMistakes: true, media: mediaSelect },
      })
      .then(
        (row) =>
          row ??
          // Fall back to any published exercise with a picture and a listed mistake.
          prisma.exercise.findFirst({
            where: { status: "PUBLISHED", media: { some: { source: "REPDB" } }, NOT: { commonMistakes: { isEmpty: true } } },
            orderBy: { name: "asc" },
            select: { slug: true, name: true, primaryMuscle: true, secondaryMuscles: true, quickCue: true, commonMistakes: true, media: mediaSelect },
          })
      ),
    prisma.exercise.findMany({
      where: { slug: { in: previewSlugs }, status: "PUBLISHED" },
      select: { slug: true, media: mediaSelect },
    }),
  ]);

  const featured: LandingFeaturedExercise | null =
    featuredRow && featuredRow.media[0]
      ? {
          slug: featuredRow.slug,
          name: featuredRow.name,
          muscles: [featuredRow.primaryMuscle, ...featuredRow.secondaryMuscles].map((m) => MUSCLE_LABELS[m]),
          quickCue: featuredRow.quickCue,
          mistake: featuredRow.commonMistakes[0] ?? null,
          peakUrl: featuredRow.media[0].url,
          startUrl: featuredRow.media[0].secondaryUrl,
        }
      : null;

  const plans: LandingPlan[] = WORKOUT_TEMPLATES.map((t) => {
    const perDay = t.workouts.map((w) =>
      estimateWorkoutMinutes(w.exercises.map((e) => ({ ...TEMPLATE_DEFAULTS, ...e })))
    );
    return {
      id: t.id,
      name: t.name,
      daysPerWeek: t.workouts.length,
      minutes: Math.round(perDay.reduce((a, b) => a + b, 0) / perDay.length),
    };
  }).sort((a, b) => a.daysPerWeek - b.daysPerWeek);

  let preview: LandingPreview | null = null;
  if (previewWorkout) {
    const imageBySlug = new Map(previewRows.map((r) => [r.slug, r.media[0]?.url ?? null]));
    const exercises = previewWorkout.exercises.map((e) => ({ ...TEMPLATE_DEFAULTS, ...e }));
    preview = {
      workoutName: previewWorkout.name,
      exerciseCount: exercises.length,
      setCount: exercises.reduce((sum, e) => sum + e.targetSets, 0),
      minutes: estimateWorkoutMinutes(exercises),
      imageUrls: previewSlugs.map((s) => imageBySlug.get(s)).filter((u): u is string => Boolean(u)).slice(0, 3),
    };
  }

  return { exerciseCount: totalExercises, withPicturesCount, muscles, featured, plans, preview };
}
