import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError } from "@/lib/api/guard";
import { getOwnedSessionOrThrow } from "@/lib/workouts/sessionOwnership";
import { getPreviousPerformance } from "@/lib/progress/previousPerformance";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    await getOwnedSessionOrThrow(userId, id);

    const session = await prisma.workoutSession.findUnique({
      where: { id },
      include: {
        exercises: {
          orderBy: { orderIndex: "asc" },
          include: {
            exercise: true,
            setLogs: { orderBy: { setNumber: "asc" } },
          },
        },
      },
    });

    if (!session) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const exercisesWithPrevious = await Promise.all(
      session.exercises.map(async (sessionExercise) => ({
        ...sessionExercise,
        previousPerformance: await getPreviousPerformance(userId, sessionExercise.exerciseId, session.id),
      }))
    );

    return NextResponse.json({ session: { ...session, exercises: exercisesWithPrevious } });
  } catch (error) {
    return handleApiError(error);
  }
}
