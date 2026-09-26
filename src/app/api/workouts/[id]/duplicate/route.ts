import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError } from "@/lib/api/guard";
import { getOwnedWorkoutOrThrow } from "@/lib/workouts/ownership";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const original = await getOwnedWorkoutOrThrow(userId, id);

    const exercises = await prisma.workoutExercise.findMany({
      where: { workoutId: id },
      orderBy: { orderIndex: "asc" },
    });

    const duplicate = await prisma.workout.create({
      data: {
        userId,
        name: `${original.name} (Copy)`,
        description: original.description,
        dayLabel: original.dayLabel,
        sourceTemplateId: original.sourceTemplateId,
        exercises: {
          create: exercises.map((e) => ({
            exerciseId: e.exerciseId,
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
      include: { exercises: true },
    });

    return NextResponse.json({ workout: duplicate }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
