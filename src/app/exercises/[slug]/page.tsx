import { notFound } from "next/navigation";
import Link from "next/link";
import {
  PlayCircle,
  TrendingUp,
  Wind,
  AlertTriangle,
  ShieldAlert,
  Dumbbell,
  Sparkles,
  ListChecks,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { getExerciseBySlug, getAlgorithmicSubstitutes } from "@/lib/exercises/queries";
import { MuscleMap } from "@/components/muscle-map/MuscleMap";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AddToWorkoutDialog } from "@/components/exercise/AddToWorkoutDialog";
import { SubstitutesList } from "@/components/exercise/SubstitutesList";
import { RecentlyViewedTracker } from "@/components/exercise/RecentlyViewedTracker";
import {
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
} from "@/lib/exercises/taxonomy";

function SectionHeading({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-foreground">
      <Icon className="size-4.5 text-primary" aria-hidden />
      {children}
    </h2>
  );
}

function StepList({ steps }: { steps: string[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step, i) => (
        <li key={i} className="flex items-start gap-3 text-sm text-foreground/90">
          <span className="mt-0.5 flex size-5.5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {i + 1}
          </span>
          <span className="leading-relaxed">{step}</span>
        </li>
      ))}
    </ol>
  );
}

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

      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{exercise.name}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Badge variant="solid">{SPLIT_LABELS[exercise.splitCategory]}</Badge>
        <Badge variant="secondary">{DIFFICULTY_LABELS[exercise.difficulty]}</Badge>
        {session?.user && (
          <Link
            href={`/progress/exercise/${exercise.slug}`}
            className="ml-auto flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <TrendingUp className="size-3.5" aria-hidden />
            My progress
          </Link>
        )}
      </div>

      {/* Short looping animation - gracefully handles missing media per the media contract. */}
      <div className="mt-5 flex h-52 items-center justify-center overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-muted to-muted/40">
        {media ? (
          <video
            src={media.url}
            poster={media.posterUrl ?? undefined}
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <PlayCircle className="size-10" aria-hidden />
            <p className="text-xs">Demonstration video coming soon</p>
          </div>
        )}
      </div>

      <section aria-labelledby="muscle-heading" className="mt-6 flex justify-center rounded-2xl border border-border bg-card py-5">
        <div>
          <h2 id="muscle-heading" className="sr-only">
            Target muscles
          </h2>
          <MuscleMap primaryMuscle={exercise.primaryMuscle} secondaryMuscles={exercise.secondaryMuscles} />
        </div>
      </section>

      <section className="mt-6 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-accent/40 to-transparent p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Quick cue</p>
        <p className="mt-1 text-lg font-semibold text-foreground">{exercise.quickCue}</p>
      </section>

      {(exercise.whyThisExercise || exercise.bestFor || exercise.whyUseIt.length > 0) && (
        <section className="mt-6">
          <SectionHeading icon={Sparkles}>Why this exercise?</SectionHeading>
          <Card>
            <CardContent className="flex flex-col gap-4 text-sm">
              {exercise.bestFor && (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Best for</p>
                  <p className="mt-0.5 font-medium text-foreground">{exercise.bestFor}</p>
                </div>
              )}
              {exercise.whyUseIt.length > 0 && (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Why use it?</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-foreground">
                    {exercise.whyUseIt.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              )}
              {exercise.programmingContext && (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">When to use it</p>
                  <p className="mt-0.5 text-foreground">{exercise.programmingContext}</p>
                </div>
              )}
              {substitutes[0] && (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Good alternative</p>
                  <p className="mt-0.5 font-medium text-foreground">{substitutes[0].name}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      )}

      <section className="mt-6">
        <SectionHeading icon={ListChecks}>Setup</SectionHeading>
        <StepList steps={exercise.setupSteps} />
      </section>

      <section className="mt-6">
        <SectionHeading icon={Dumbbell}>Execution</SectionHeading>
        <StepList steps={exercise.executionSteps} />
      </section>

      <section className="mt-6">
        <SectionHeading icon={Wind}>Breathing</SectionHeading>
        <p className="text-sm leading-relaxed text-foreground/90">{exercise.breathing}</p>
      </section>

      <section className="mt-6">
        <SectionHeading icon={AlertTriangle}>Common mistakes</SectionHeading>
        <ul className="flex flex-col gap-2">
          {exercise.commonMistakes.map((mistake, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-foreground/90">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive/70" />
              <span className="leading-relaxed">{mistake}</span>
            </li>
          ))}
        </ul>
      </section>

      {exercise.safetyNotes.length > 0 && (
        <section className="mt-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400 gym:text-amber-400">
            <ShieldAlert className="size-4" aria-hidden />
            Safety notes
          </h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-amber-800 dark:text-amber-300 gym:text-amber-200">
            {exercise.safetyNotes.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6">
        <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Equipment</h2>
        <div className="flex flex-wrap gap-1.5">
          {exercise.equipment.map((e) => (
            <Badge key={e} variant="secondary">
              {EQUIPMENT_LABELS[e]}
            </Badge>
          ))}
        </div>
      </section>

      {exercise.secondaryMuscles.length > 0 && (
        <section className="mt-4">
          <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Secondary muscles</h2>
          <div className="flex flex-wrap gap-1.5">
            {exercise.secondaryMuscles.map((m) => (
              <Badge key={m} variant="secondary">
                {MUSCLE_LABELS[m]}
              </Badge>
            ))}
          </div>
        </section>
      )}

      {substitutes.length > 0 && (
        <section className="mt-6">
          <SectionHeading icon={Dumbbell}>
            {replaceContext ? "Can't use this equipment?" : "Alternatives"}
          </SectionHeading>
          <SubstitutesList candidates={substitutes} replaceContext={replaceContext} />
        </section>
      )}

      {!replaceContext && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-border bg-background/95 p-3 backdrop-blur-lg md:static md:mt-8 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
          <div className="mx-auto max-w-2xl">
            <AddToWorkoutDialog exerciseId={exercise.id} exerciseName={exercise.name} />
          </div>
        </div>
      )}
    </div>
  );
}
