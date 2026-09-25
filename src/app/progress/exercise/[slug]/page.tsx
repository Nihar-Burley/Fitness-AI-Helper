import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { format } from "date-fns";
import { TrendingUp, Sparkles } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getExerciseProgress } from "@/lib/progress/exerciseProgress";
import { computeProgressionSuggestion } from "@/lib/progress/progressionSuggestion";
import { StrengthChart } from "@/components/progress/StrengthChart";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const exercise = await prisma.exercise.findUnique({ where: { slug }, select: { name: true } });
  return {
    title: exercise ? `${exercise.name} progress` : "Progress",
    robots: { index: false, follow: false },
  };
}

export default async function ExerciseProgressPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth();
  const userId = session!.user.id;

  const exercise = await prisma.exercise.findUnique({ where: { slug }, select: { id: true, name: true } });
  if (!exercise) notFound();

  const progress = await getExerciseProgress(userId, exercise.id);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{exercise.name}</h1>
      <p className="text-sm text-muted-foreground">Progress</p>

      {!progress ? (
        <div className="mt-6">
          <EmptyState
            icon={TrendingUp}
            title="No history yet"
            description="Log this exercise in a workout to start tracking progress."
          />
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Best weight" value={`${progress.bestWeight} kg`} />
            <Stat label="Best reps" value={String(progress.bestReps)} />
            <Stat label="Est. 1RM" value={`${progress.bestEstimated1RM} kg`} />
            <Stat label="Sessions" value={String(progress.sessionsCount)} />
          </div>

          <section className="mt-6">
            <h2 className="mb-3 text-lg font-semibold text-foreground">Strength Trend</h2>
            <StrengthChart data={progress.history} />
          </section>

          {(() => {
            const suggestion = computeProgressionSuggestion(
              progress.lastSessionSets,
              progress.lastSessionRepRange.min,
              progress.lastSessionRepRange.max
            );
            if (!suggestion) return null;
            return (
              <section className="mt-6 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-accent/40 to-transparent p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
                  <Sparkles className="size-3.5" aria-hidden />
                  Suggested next target
                </p>
                <p className="mt-1 text-lg font-bold text-foreground">
                  {suggestion.suggestedWeight} kg &times; {suggestion.suggestedReps}
                </p>
                <p className="mt-1 text-sm text-foreground/80">{suggestion.rationale}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Based on your last session: {suggestion.basis.weight} kg &times; {suggestion.basis.reps}. This is
                  only a suggestion - adjust it freely when you log your next set.
                </p>
              </section>
            );
          })()}

          {progress.lastPerformed && (
            <p className="mt-4 text-sm text-muted-foreground">
              Last performed {format(progress.lastPerformed, "d MMMM yyyy")} &middot; Total volume{" "}
              {progress.totalVolume.toLocaleString()} kg
            </p>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="items-center gap-1 py-4 text-center">
      <p className="text-lg font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </Card>
  );
}
