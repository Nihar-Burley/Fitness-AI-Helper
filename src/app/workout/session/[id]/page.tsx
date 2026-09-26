import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPreviousPerformance } from "@/lib/progress/previousPerformance";
import { getUnseenSessionPersonalRecords } from "@/lib/progress/unseenPersonalRecords";
import { ActiveWorkout } from "@/components/workout/ActiveWorkout";

export const metadata: Metadata = {
  title: "Active Workout",
  robots: { index: false, follow: false },
};

export default async function ActiveWorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const userId = session!.user.id;

  const workoutSession = await prisma.workoutSession.findUnique({
    where: { id },
    include: {
      exercises: {
        orderBy: { orderIndex: "asc" },
        include: {
          exercise: {
            select: {
              id: true,
              name: true,
              slug: true,
              primaryMuscle: true,
              secondaryMuscles: true,
              quickCue: true,
              trackingType: true,
            },
          },
          setLogs: { orderBy: { setNumber: "asc" } },
        },
      },
    },
  });

  if (!workoutSession || workoutSession.userId !== userId) notFound();

  if (workoutSession.status !== "IN_PROGRESS") {
    redirect(`/history/${id}`);
  }

  const exercisesWithPrevious = await Promise.all(
    workoutSession.exercises.map(async (sessionExercise) => ({
      id: sessionExercise.id,
      exercise: sessionExercise.exercise,
      targetSets: sessionExercise.targetSets,
      targetRepMin: sessionExercise.targetRepMin,
      targetRepMax: sessionExercise.targetRepMax,
      targetWeight: sessionExercise.targetWeight,
      restSeconds: sessionExercise.restSeconds,
      setLogs: sessionExercise.setLogs.map((s) => ({
        id: s.id,
        setNumber: s.setNumber,
        weight: s.weight,
        reps: s.reps,
        durationSeconds: s.durationSeconds,
        distanceMeters: s.distanceMeters,
      })),
      previousPerformance: await getPreviousPerformance(userId, sessionExercise.exerciseId, workoutSession.id).then(
        (p) => (p ? { performedAt: p.performedAt.toISOString(), sets: p.sets } : null)
      ),
    }))
  );

  const initialPrQueue = await getUnseenSessionPersonalRecords(userId, workoutSession.id);

  return (
    <ActiveWorkout
      sessionId={workoutSession.id}
      workoutName={workoutSession.workoutName}
      initialExercises={exercisesWithPrevious}
      initialPrQueue={initialPrQueue}
    />
  );
}
