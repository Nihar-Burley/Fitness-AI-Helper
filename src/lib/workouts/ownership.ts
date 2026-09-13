import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api/guard";

export async function getOwnedWorkoutOrThrow(userId: string, workoutId: string) {
  const workout = await prisma.workout.findUnique({ where: { id: workoutId } });
  if (!workout || workout.userId !== userId) {
    throw new ApiError(404, "Workout not found");
  }
  return workout;
}

export async function getOwnedWorkoutExerciseOrThrow(userId: string, workoutId: string, workoutExerciseId: string) {
  const workoutExercise = await prisma.workoutExercise.findUnique({
    where: { id: workoutExerciseId },
    include: { workout: true },
  });
  if (!workoutExercise || workoutExercise.workoutId !== workoutId || workoutExercise.workout.userId !== userId) {
    throw new ApiError(404, "Workout exercise not found");
  }
  return workoutExercise;
}
