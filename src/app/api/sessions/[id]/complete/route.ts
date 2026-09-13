import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError, ApiError } from "@/lib/api/guard";
import { getOwnedSessionOrThrow } from "@/lib/workouts/sessionOwnership";
import { completeSessionSchema } from "@/lib/validation/sessions";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const existing = await getOwnedSessionOrThrow(userId, id);

    if (existing.status !== "IN_PROGRESS") {
      throw new ApiError(409, "Session is already finished");
    }

    const body = await request.json().catch(() => ({}));
    const parsed = completeSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const completedAt = new Date();
    const durationSeconds = Math.max(0, Math.round((completedAt.getTime() - existing.startedAt.getTime()) / 1000));

    const session = await prisma.workoutSession.update({
      where: { id },
      data: {
        status: "COMPLETED",
        completedAt,
        durationSeconds,
        notes: parsed.data.notes ?? undefined,
      },
      include: {
        exercises: { include: { setLogs: true } },
      },
    });

    return NextResponse.json({ session });
  } catch (error) {
    return handleApiError(error);
  }
}
