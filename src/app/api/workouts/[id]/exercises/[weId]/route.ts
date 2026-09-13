import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError, ApiError } from "@/lib/api/guard";
import { getOwnedWorkoutExerciseOrThrow } from "@/lib/workouts/ownership";
import { updateWorkoutExerciseSchema } from "@/lib/validation/workouts";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; weId: string }> }
) {
  try {
    const userId = await requireUserId();
    const { id, weId } = await params;
    await getOwnedWorkoutExerciseOrThrow(userId, id, weId);

    const body = await request.json().catch(() => null);
    const parsed = updateWorkoutExerciseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    if (parsed.data.exerciseId) {
      const exercise = await prisma.exercise.findUnique({ where: { id: parsed.data.exerciseId } });
      if (!exercise) throw new ApiError(404, "Replacement exercise not found");
    }

    const workoutExercise = await prisma.workoutExercise.update({
      where: { id: weId },
      data: parsed.data,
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
