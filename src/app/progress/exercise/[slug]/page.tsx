import { notFound } from "next/navigation";
import { format } from "date-fns";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getExerciseProgress } from "@/lib/progress/exerciseProgress";
import { computeProgressionSuggestion } from "@/lib/progress/progressionSuggestion";
import { StrengthChart } from "@/components/progress/StrengthChart";
import { EmptyState } from "@/components/ui/EmptyState";
import { TrendingUp } from "lucide-react";

export default async function ExerciseProgressPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth();
  const userId = session!.user.id;

  const exercise = await prisma.exercise.findUnique({ where: { slug }, select: { id: true, name: true } });
  if (!exercise) notFound();

  const progress = await getExerciseProgress(userId, exercise.id);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{exercise.name}</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400">Progress</p>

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
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Best weight" value={`${progress.bestWeight} kg`} />
            <Stat label="Best reps" value={String(progress.bestReps)} />
            <Stat label="Est. 1RM" value={`${progress.bestEstimated1RM} kg`} />
            <Stat label="Sessions" value={String(progress.sessionsCount)} />
          </div>

          <section className="mt-6">
            <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Strength Trend</h2>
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
              <section className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-900 dark:bg-orange-950/30">
                <p className="text-xs font-semibold uppercase tracking-wide text-orange-700 dark:text-orange-400">
                  Suggested next target
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {suggestion.suggestedWeight} kg × {suggestion.suggestedReps}
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{suggestion.rationale}</p>
                <p className="mt-2 text-xs text-slate-400">
                  Based on your last session: {suggestion.basis.weight} kg × {suggestion.basis.reps}. This is only a
                  suggestion - adjust it freely when you log your next set.
                </p>
              </section>
            );
          })()}

          {progress.lastPerformed && (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              Last performed {format(progress.lastPerformed, "d MMMM yyyy")} · Total volume{" "}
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
    <div className="rounded-xl border border-slate-200 p-3 text-center dark:border-slate-800">
      <p className="text-lg font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}
