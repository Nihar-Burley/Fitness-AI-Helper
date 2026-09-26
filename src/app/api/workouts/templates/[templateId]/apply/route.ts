import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError, ApiError } from "@/lib/api/guard";
import { WORKOUT_TEMPLATES } from "@/lib/workouts/templates";

export async function POST(request: Request, { params }: { params: Promise<{ templateId: string }> }) {
  try {
    const userId = await requireUserId();
    const { templateId } = await params;

    const template = WORKOUT_TEMPLATES.find((t) => t.id === templateId);
    if (!template) throw new ApiError(404, "Template not found");

    const allSlugs = Array.from(new Set(template.workouts.flatMap((w) => w.exercises.map((e) => e.exerciseSlug))));
    const exercises = await prisma.exercise.findMany({ where: { slug: { in: allSlugs } } });
    const exerciseBySlug = new Map(exercises.map((e) => [e.slug, e]));

    const createdWorkoutIds: string[] = [];

    for (const templateWorkout of template.workouts) {
      const exerciseRows = templateWorkout.exercises
        .map((te, index) => {
          const exercise = exerciseBySlug.get(te.exerciseSlug);
          if (!exercise) return null;
          return {
            exerciseId: exercise.id,
            orderIndex: index,
            targetSets: te.targetSets ?? 3,
            targetRepMin: te.targetRepMin ?? 8,
            targetRepMax: te.targetRepMax ?? 12,
            restSeconds: te.restSeconds ?? 90,
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null);

      const workout = await prisma.workout.create({
        data: {
          userId,
          name: templateWorkout.name,
          dayLabel: templateWorkout.dayLabel,
          description: `From template: ${template.name}`,
          sourceTemplateId: template.id,
          exercises: { create: exerciseRows },
        },
      });
      createdWorkoutIds.push(workout.id);
    }

    return NextResponse.json({ workoutIds: createdWorkoutIds }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
