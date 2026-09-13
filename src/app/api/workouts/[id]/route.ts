import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError } from "@/lib/api/guard";
import { getOwnedWorkoutOrThrow } from "@/lib/workouts/ownership";
import { updateWorkoutSchema } from "@/lib/validation/workouts";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    await getOwnedWorkoutOrThrow(userId, id);

    const workout = await prisma.workout.findUnique({
      where: { id },
      include: {
        exercises: {
          orderBy: { orderIndex: "asc" },
          include: { exercise: true },
        },
      },
    });

    return NextResponse.json({ workout });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    await getOwnedWorkoutOrThrow(userId, id);

    const body = await request.json().catch(() => null);
    const parsed = updateWorkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const workout = await prisma.workout.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ workout });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    await getOwnedWorkoutOrThrow(userId, id);

    // Archive rather than hard-delete: workout history references this template
    // and users may want to restore an archived plan later.
    const workout = await prisma.workout.update({
      where: { id },
      data: { archivedAt: new Date() },
    });

    return NextResponse.json({ workout });
  } catch (error) {
    return handleApiError(error);
  }
}
