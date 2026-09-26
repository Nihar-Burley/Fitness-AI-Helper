import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WorkoutBuilder } from "@/components/workout/WorkoutBuilder";
import { workoutOrigin } from "@/lib/workouts/templates";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const workout = await prisma.workout.findUnique({ where: { id }, select: { name: true } });
  return {
    title: workout?.name ?? "Workout",
    robots: { index: false, follow: false },
  };
}

export default async function WorkoutBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const userId = session!.user.id;

  const workout = await prisma.workout.findUnique({
    where: { id },
    include: {
      exercises: {
        orderBy: { orderIndex: "asc" },
        include: {
          exercise: { select: { id: true, name: true, slug: true, primaryMuscle: true, trackingType: true } },
        },
      },
    },
  });

  if (!workout || workout.userId !== userId) notFound();

  return (
    <WorkoutBuilder
      workoutId={workout.id}
      initialName={workout.name}
      initialDescription={workout.description}
      initialExercises={workout.exercises}
      initialScheduledWeekdays={workout.scheduledWeekdays}
      origin={workoutOrigin(workout.sourceTemplateId)}
    />
  );
}
