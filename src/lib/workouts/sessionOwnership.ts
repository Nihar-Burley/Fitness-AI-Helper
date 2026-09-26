import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/guard";

export async function getOwnedSessionOrThrow(userId: string, sessionId: string) {
  const session = await prisma.workoutSession.findUnique({ where: { id: sessionId } });
  if (!session || session.userId !== userId) {
    throw new ApiError(404, "Workout session not found");
  }
  return session;
}

export async function getOwnedSessionExerciseOrThrow(userId: string, sessionId: string, sessionExerciseId: string) {
  const sessionExercise = await prisma.sessionExercise.findUnique({
    where: { id: sessionExerciseId },
    include: { session: true, exercise: { select: { trackingType: true } } },
  });
  if (
    !sessionExercise ||
    sessionExercise.workoutSessionId !== sessionId ||
    sessionExercise.session.userId !== userId
  ) {
    throw new ApiError(404, "Session exercise not found");
  }
  return sessionExercise;
}
