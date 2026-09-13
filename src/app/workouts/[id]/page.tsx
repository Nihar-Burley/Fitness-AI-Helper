import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WorkoutBuilder } from "@/components/workout/WorkoutBuilder";

export default async function WorkoutBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const userId = session!.user.id;

  const workout = await prisma.workout.findUnique({
    where: { id },
    include: {
      exercises: {
        orderBy: { orderIndex: "asc" },
        include: { exercise: { select: { id: true, name: true, slug: true, primaryMuscle: true } } },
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
    />
  );
}
