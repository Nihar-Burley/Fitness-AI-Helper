import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError, ApiError } from "@/lib/api/guard";
import { getOwnedWorkoutOrThrow } from "@/lib/workouts/ownership";
import { reorderWorkoutExercisesSchema } from "@/lib/validation/workouts";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    await getOwnedWorkoutOrThrow(userId, id);

    const body = await request.json().catch(() => null);
    const parsed = reorderWorkoutExercisesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const existing = await prisma.workoutExercise.findMany({ where: { workoutId: id }, select: { id: true } });
    const existingIds = new Set(existing.map((e) => e.id));
    const { orderedIds } = parsed.data;

    if (orderedIds.length !== existingIds.size || !orderedIds.every((oid) => existingIds.has(oid))) {
      throw new ApiError(400, "orderedIds must match the workout's current exercises exactly");
    }

    await prisma.$transaction(
      orderedIds.map((weId, index) =>
        prisma.workoutExercise.update({ where: { id: weId }, data: { orderIndex: index } })
      )
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
