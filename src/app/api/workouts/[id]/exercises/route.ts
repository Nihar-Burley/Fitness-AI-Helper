import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError, ApiError } from "@/lib/api/guard";
import { getOwnedWorkoutOrThrow } from "@/lib/workouts/ownership";
import { addWorkoutExerciseSchema } from "@/lib/validation/workouts";
import { defaultPrescription } from "@/lib/exercises/trackingType";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    await getOwnedWorkoutOrThrow(userId, id);

    const body = await request.json().catch(() => null);
    const parsed = addWorkoutExerciseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const exercise = await prisma.exercise.findUnique({ where: { id: parsed.data.exerciseId } });
    if (!exercise) throw new ApiError(404, "Exercise not found");
    const defaults = defaultPrescription(exercise.trackingType, exercise.category);

    const last = await prisma.workoutExercise.findFirst({
      where: { workoutId: id },
      orderBy: { orderIndex: "desc" },
    });

    const workoutExercise = await prisma.workoutExercise.create({
      data: {
        workoutId: id,
        exerciseId: parsed.data.exerciseId,
        orderIndex: (last?.orderIndex ?? -1) + 1,
        targetSets: parsed.data.targetSets ?? defaults.sets,
        targetRepMin: parsed.data.targetRepMin ?? defaults.min,
        targetRepMax: parsed.data.targetRepMax ?? defaults.max,
        targetWeight: parsed.data.targetWeight ?? undefined,
        restSeconds: parsed.data.restSeconds ?? defaults.restSeconds,
        notes: parsed.data.notes ?? undefined,
      },
      include: { exercise: true },
    });

    await prisma.workout.update({ where: { id }, data: { updatedAt: new Date() } });

    return NextResponse.json({ workoutExercise }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
