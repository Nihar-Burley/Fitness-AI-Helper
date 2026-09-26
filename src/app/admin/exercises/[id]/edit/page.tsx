import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { ExerciseForm } from "@/components/admin/ExerciseForm";

export const metadata: Metadata = {
  title: "Edit Exercise",
  robots: { index: false, follow: false },
};

export default async function EditExercisePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const exercise = await prisma.exercise.findUnique({
    where: { id },
    include: { media: { where: { kind: "MUSCLE_ILLUSTRATION" }, take: 1 } },
  });
  if (!exercise) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Edit Exercise</h1>
      <ExerciseForm
        exerciseId={exercise.id}
        initial={{
          name: exercise.name,
          description: exercise.description,
          primaryMuscle: exercise.primaryMuscle,
          secondaryMuscles: exercise.secondaryMuscles,
          splitCategory: exercise.splitCategory,
          category: exercise.category,
          movementPattern: exercise.movementPattern,
          equipment: exercise.equipment,
          trackingType: exercise.trackingType,
          difficulty: exercise.difficulty,
          quickCue: exercise.quickCue,
          setupSteps: exercise.setupSteps,
          executionSteps: exercise.executionSteps,
          breathing: exercise.breathing,
          commonMistakes: exercise.commonMistakes,
          safetyNotes: exercise.safetyNotes,
          bestFor: exercise.bestFor ?? "",
          whyUseIt: exercise.whyUseIt,
          programmingContext: exercise.programmingContext ?? "",
          status: exercise.status,
          muscleIllustrationUrl: exercise.media[0]?.url ?? "",
        }}
      />
    </div>
  );
}
