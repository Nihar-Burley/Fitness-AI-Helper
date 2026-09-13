import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError, ApiError } from "@/lib/api/guard";
import { getOwnedSessionOrThrow } from "@/lib/workouts/sessionOwnership";
import { updateSetSchema } from "@/lib/validation/sessions";

async function getOwnedSetOrThrow(userId: string, sessionId: string, setId: string) {
  const set = await prisma.setLog.findUnique({
    where: { id: setId },
    include: { sessionExercise: { include: { session: true } } },
  });
  if (
    !set ||
    set.sessionExercise.workoutSessionId !== sessionId ||
    set.sessionExercise.session.userId !== userId
  ) {
    throw new ApiError(404, "Set not found");
  }
  return set;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; setId: string }> }
) {
  try {
    const userId = await requireUserId();
    const { id, setId } = await params;
    await getOwnedSetOrThrow(userId, id, setId);

    const body = await request.json().catch(() => null);
    const parsed = updateSetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const set = await prisma.setLog.update({ where: { id: setId }, data: parsed.data });
    return NextResponse.json({ set });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; setId: string }> }
) {
  try {
    const userId = await requireUserId();
    const { id, setId } = await params;
    const session = await getOwnedSessionOrThrow(userId, id);
    await getOwnedSetOrThrow(userId, id, setId);

    if (session.status !== "IN_PROGRESS") {
      throw new ApiError(409, "Cannot remove sets from a session that is not in progress");
    }

    await prisma.setLog.delete({ where: { id: setId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
