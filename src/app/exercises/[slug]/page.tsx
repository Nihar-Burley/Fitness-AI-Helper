import { notFound } from "next/navigation";
import Link from "next/link";
import { PlayCircle, TrendingUp } from "lucide-react";
import { auth } from "@/lib/auth";
import { getExerciseBySlug, getAlgorithmicSubstitutes } from "@/lib/exercises/queries";
import { MuscleMap } from "@/components/muscle-map/MuscleMap";
import { Badge } from "@/components/ui/Badge";
import { AddToWorkoutDialog } from "@/components/exercise/AddToWorkoutDialog";
import { SubstitutesList } from "@/components/exercise/SubstitutesList";
import { RecentlyViewedTracker } from "@/components/exercise/RecentlyViewedTracker";
import {
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
} from "@/lib/exercises/taxonomy";

export default async function ExerciseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ replaceIn?: string; at?: string }>;
}) {
  const { slug } = await params;
  const { replaceIn, at } = await searchParams;

  const exercise = await getExerciseBySlug(slug);
  if (!exercise) notFound();

  const session = await auth();

  const curatedSubstitutes = exercise.substitutesFrom.map((s) => s.toExercise);
  const substitutes =
    curatedSubstitutes.length > 0 ? curatedSubstitutes : await getAlgorithmicSubstitutes(exercise.id);

  const replaceContext = replaceIn && at ? { workoutId: replaceIn, workoutExerciseId: at } : undefined;
  const media = exercise.media[0];

  return (
    <div className="mx-auto max-w-2xl pb-28 md:pb-10">
      <RecentlyViewedTracker slug={exercise.slug} name={exercise.name} />
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{exercise.name}</h1>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <Badge>{SPLIT_LABELS[exercise.splitCategory]}</Badge>
        <Badge>{DIFFICULTY_LABELS[exercise.difficulty]}</Badge>
        {session?.user && (
          <Link
            href={`/progress/exercise/${exercise.slug}`}
            className="ml-auto flex items-center gap-1 text-xs font-medium text-orange-700 hover:underline dark:text-orange-400"
          >
            <TrendingUp className="size-3.5" aria-hidden />
            My progress
          </Link>
        )}
      </div>

      {/* Short looping animation - gracefully handles missing media per the media contract. */}
      <div className="mt-4 flex h-48 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-900 gym:bg-neutral-950">
        {media ? (
          <video
            src={media.url}
            poster={media.posterUrl ?? undefined}
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full rounded-xl object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-slate-400 dark:text-slate-600">
            <PlayCircle className="size-10" aria-hidden />
            <p className="text-xs">Demonstration video coming soon</p>
          </div>
        )}
      </div>

      <section aria-labelledby="muscle-heading" className="mt-6 flex justify-center">
        <div>
          <h2 id="muscle-heading" className="sr-only">
            Target muscles
          </h2>
          <MuscleMap primaryMuscle={exercise.primaryMuscle} secondaryMuscles={exercise.secondaryMuscles} />
        </div>
      </section>

      <section className="mt-6 rounded-xl bg-orange-50 p-4 dark:bg-orange-950/30 gym:bg-neutral-900">
        <p className="text-xs font-semibold uppercase tracking-wide text-orange-700 dark:text-orange-400">
          Quick cue
        </p>
        <p className="mt-1 text-lg font-medium text-slate-900 dark:text-white">{exercise.quickCue}</p>
      </section>

      {(exercise.whyThisExercise || exercise.bestFor || exercise.whyUseIt.length > 0) && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Why this exercise?</h2>
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
            {exercise.bestFor && (
              <div>
                <p className="font-medium text-slate-500 dark:text-slate-400">Best for</p>
                <p className="text-slate-900 dark:text-white">{exercise.bestFor}</p>
              </div>
            )}
            {exercise.whyUseIt.length > 0 && (
              <div>
                <p className="font-medium text-slate-500 dark:text-slate-400">Why use it?</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-900 dark:text-white">
                  {exercise.whyUseIt.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            )}
            {exercise.programmingContext && (
              <div>
                <p className="font-medium text-slate-500 dark:text-slate-400">When to use it</p>
                <p className="text-slate-900 dark:text-white">{exercise.programmingContext}</p>
              </div>
            )}
            {substitutes[0] && (
              <div>
                <p className="font-medium text-slate-500 dark:text-slate-400">Good alternative</p>
                <p className="text-slate-900 dark:text-white">{substitutes[0].name}</p>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Setup</h2>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
          {exercise.setupSteps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Execution</h2>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
          {exercise.executionSteps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Breathing</h2>
        <p className="text-sm text-slate-700 dark:text-slate-300">{exercise.breathing}</p>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Common mistakes</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
          {exercise.commonMistakes.map((mistake, i) => (
            <li key={i}>{mistake}</li>
          ))}
        </ul>
      </section>

      {exercise.safetyNotes.length > 0 && (
        <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
          <h2 className="mb-2 text-sm font-semibold text-amber-800 dark:text-amber-300">Safety notes</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-amber-800 dark:text-amber-300">
            {exercise.safetyNotes.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Equipment</h2>
        <div className="flex flex-wrap gap-1.5">
          {exercise.equipment.map((e) => (
            <Badge key={e}>{EQUIPMENT_LABELS[e]}</Badge>
          ))}
        </div>
      </section>

      {exercise.secondaryMuscles.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Secondary muscles</h2>
          <div className="flex flex-wrap gap-1.5">
            {exercise.secondaryMuscles.map((m) => (
              <Badge key={m}>{MUSCLE_LABELS[m]}</Badge>
            ))}
          </div>
        </section>
      )}

      {substitutes.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">
            {replaceContext ? "Can't use this equipment?" : "Alternatives"}
          </h2>
          <SubstitutesList candidates={substitutes} replaceContext={replaceContext} />
        </section>
      )}

      {!replaceContext && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-slate-200 bg-white p-3 md:static md:mt-8 md:border-0 md:bg-transparent md:p-0 dark:border-slate-800 dark:bg-slate-950 gym:border-neutral-800 gym:bg-black">
          <div className="mx-auto max-w-2xl">
            <AddToWorkoutDialog exerciseId={exercise.id} exerciseName={exercise.name} />
          </div>
        </div>
      )}
    </div>
  );
}
