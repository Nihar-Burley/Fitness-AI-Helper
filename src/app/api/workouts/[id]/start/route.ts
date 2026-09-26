import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError, ApiError } from "@/lib/api/guard";
import { getOwnedWorkoutOrThrow } from "@/lib/workouts/ownership";
import { startSessionSchema } from "@/lib/validation/sessions";
import { finalizeStaleSessions } from "@/lib/workouts/unfinishedSessions";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const workout = await getOwnedWorkoutOrThrow(userId, id);

    const body = await request.json().catch(() => ({}));
    const parsed = startSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    if (parsed.data.clientId) {
      const existing = await prisma.workoutSession.findUnique({ where: { clientId: parsed.data.clientId } });
      if (existing) return NextResponse.json({ session: existing }, { status: 200 });
    }

    // Close out sessions abandoned long ago so their sets reach progress and history.
    await finalizeStaleSessions(userId);

    const exercises = await prisma.workoutExercise.findMany({
      where: { workoutId: id },
      orderBy: { orderIndex: "asc" },
      include: { exercise: { select: { name: true } } },
    });

    if (exercises.length === 0) {
      throw new ApiError(400, "Add at least one exercise before starting this workout");
    }

    const session = await prisma.workoutSession.create({
      data: {
        userId,
        workoutId: workout.id,
        workoutName: workout.name,
        status: "IN_PROGRESS",
        clientId: parsed.data.clientId,
        exercises: {
          create: exercises.map((e) => ({
            exerciseId: e.exerciseId,
            exerciseName: e.exercise.name,
            orderIndex: e.orderIndex,
            targetSets: e.targetSets,
            targetRepMin: e.targetRepMin,
            targetRepMax: e.targetRepMax,
            targetWeight: e.targetWeight,
            restSeconds: e.restSeconds,
            notes: e.notes,
          })),
        },
      },
      include: { exercises: { orderBy: { orderIndex: "asc" } } },
    });

    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
