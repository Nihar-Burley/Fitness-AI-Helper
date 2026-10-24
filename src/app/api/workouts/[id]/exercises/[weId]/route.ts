import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError, ApiError } from "@/lib/api/guard";
import { getOwnedWorkoutExerciseOrThrow } from "@/lib/workouts/ownership";
import { updateWorkoutExerciseSchema } from "@/lib/validation/workouts";
import { defaultPrescription } from "@/lib/exercises/trackingType";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; weId: string }> }
) {
  try {
    const userId = await requireUserId();
    const { id, weId } = await params;
    const current = await getOwnedWorkoutExerciseOrThrow(userId, id, weId);

    const body = await request.json().catch(() => null);
    const parsed = updateWorkoutExerciseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    let data = parsed.data;
    if (parsed.data.exerciseId && parsed.data.exerciseId !== current.exerciseId) {
      const [exercise, previous] = await Promise.all([
        prisma.exercise.findUnique({ where: { id: parsed.data.exerciseId } }),
        prisma.exercise.findUnique({ where: { id: current.exerciseId }, select: { trackingType: true } }),
      ]);
      if (!exercise) throw new ApiError(404, "Replacement exercise not found");
      // A swap keeps sets, reps and rest when both exercises are measured the same way. Across
      // types (a plank for a press) the old numbers mean something else, so start from the new
      // exercise's defaults unless the request sets them.
      if (previous?.trackingType !== exercise.trackingType) {
        const defaults = defaultPrescription(exercise.trackingType, exercise.category);
        data = {
          targetSets: defaults.sets,
          targetRepMin: defaults.min,
          targetRepMax: defaults.max,
          restSeconds: defaults.restSeconds,
          targetWeight: null,
          ...parsed.data,
        };
      }
    }

    const workoutExercise = await prisma.workoutExercise.update({
      where: { id: weId },
      data,
      include: { exercise: true },
    });

    await prisma.workout.update({ where: { id }, data: { updatedAt: new Date() } });

    return NextResponse.json({ workoutExercise });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; weId: string }> }
) {
  try {
    const userId = await requireUserId();
    const { id, weId } = await params;
    await getOwnedWorkoutExerciseOrThrow(userId, id, weId);

    // Removes only this workout's template row. The global exercise, and all
    // historical SessionExercise/SetLog snapshots, are untouched by design.
    await prisma.workoutExercise.delete({ where: { id: weId } });
    await prisma.workout.update({ where: { id }, data: { updatedAt: new Date() } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
