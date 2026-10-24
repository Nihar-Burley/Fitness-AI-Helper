import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ShieldAlert, Wind } from "lucide-react";
import { auth } from "@/lib/auth";
import { getExerciseBySlug, getAlgorithmicSubstitutes } from "@/lib/exercises/queries";
import { getExerciseNumbers } from "@/lib/progress/exerciseNumbers";
import { MuscleMap } from "@/components/muscle-map/MuscleMap";
import { AddToWorkoutDialog } from "@/components/exercise/AddToWorkoutDialog";
import { SubstitutesList } from "@/components/exercise/SubstitutesList";
import { RecentlyViewedTracker } from "@/components/exercise/RecentlyViewedTracker";
import { MuscleIllustration } from "@/components/exercise/MuscleIllustration";
import { TargetMuscles } from "@/components/exercise/TargetMuscles";
import { ExerciseNumbersStrip } from "@/components/exercise/detail/ExerciseNumbersStrip";
import { ScrollIntoViewOnLoad } from "@/components/exercise/detail/ScrollIntoViewOnLoad";
import {
  StepCarousel,
  StepDots,
  StepGuideProvider,
  StepPicture,
  StepTimeline,
  type GuideMedia,
  type GuideStep,
} from "@/components/exercise/detail/StepGuide";
import { CATEGORY_SHORT_LABELS, DIFFICULTY_LABELS, EQUIPMENT_LABELS, SPLIT_LABELS } from "@/lib/exercises/taxonomy";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const exercise = await getExerciseBySlug(slug);
  if (!exercise) return { title: "Exercise not found" };
  return { title: exercise.name, description: exercise.quickCue || exercise.description.slice(0, 155) };
}

function Chip({ children, soft }: { children: React.ReactNode; soft?: boolean }) {
  return (
    <span
      className={
        soft
          ? "inline-flex h-7 items-center rounded-full bg-primary-soft px-3 text-[12.5px] font-bold text-primary"
          : "inline-flex h-7 items-center rounded-full border bg-card px-3 text-[12.5px] font-bold"
      }
    >
      {children}
    </span>
  );
}

function sentenceList(values: string[]) {
  const text = values.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

/**
 * Exercise detail, redesign round 3: Design B "Step by step" with design A's "your numbers" strip.
 * Phone and desktop share one set of elements: on phone the two columns dissolve
 * (`display: contents`) and each block takes its place in the single column through `order`.
 */
export default async function ExerciseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ replaceIn?: string; at?: string; tab?: string }>;
}) {
  const { slug } = await params;
  const { replaceIn, at, tab } = await searchParams;

  const exercise = await getExerciseBySlug(slug);
  if (!exercise) notFound();

  const session = await auth();
  const userId = session?.user?.id;

  const curatedSubstitutes = exercise.substitutesFrom.map((s) => s.toExercise);
  const [substitutes, numbers] = await Promise.all([
    curatedSubstitutes.length > 0 ? curatedSubstitutes : getAlgorithmicSubstitutes(exercise.id),
    userId ? getExerciseNumbers(userId, exercise.id, exercise.trackingType) : null,
  ]);

  const replaceContext = replaceIn && at ? { workoutId: replaceIn, workoutExerciseId: at } : undefined;
  // Arriving to swap an exercise (from the workout builder or Gym Mode) jumps straight to the
  // alternatives; only the builder's link carries the context that makes Replace work.
  const wantsAlternatives = (tab === "alternatives" || Boolean(replaceContext)) && substitutes.length > 0;

  const videoMedia = exercise.media.find((m) => m.kind === "LOOP_VIDEO" || m.kind === "GIF");
  const imageMedia = exercise.media.find((m) => m.kind === "IMAGE");
  const illustration = exercise.media.find((m) => m.kind === "MUSCLE_ILLUSTRATION");
  const media: GuideMedia = videoMedia
    ? { kind: "video", url: videoMedia.url, posterUrl: videoMedia.posterUrl }
    : imageMedia
      ? { kind: "image", peakUrl: imageMedia.url, startUrl: imageMedia.secondaryUrl }
      : { kind: "none" };
  const hasPoses = media.kind === "image" && Boolean(media.startUrl);

  const steps: GuideStep[] = [
    ...exercise.setupSteps.map((text) => ({ text, phase: "setup" as const })),
    ...exercise.executionSteps.map((text) => ({ text, phase: "execution" as const })),
  ];

  const sectionLabel =
    exercise.category === "STRENGTH" ? SPLIT_LABELS[exercise.splitCategory] : CATEGORY_SHORT_LABELS[exercise.category];
  const hasWhy = Boolean(exercise.bestFor || exercise.whyUseIt.length > 0 || exercise.programmingContext);

  const muscleTile = (
    <section aria-label="Muscles worked" className="rounded-[22px] border bg-card p-4">
      {illustration && (
        <div className="mb-3">
          <MuscleIllustration url={illustration.url} exerciseName={exercise.name} />
        </div>
      )}
      <TargetMuscles
        primaryMuscle={exercise.primaryMuscle}
        secondaryMuscles={exercise.secondaryMuscles}
        modelUrl="/models/anatomy-transformed.glb"
        twoD={<MuscleMap primaryMuscle={exercise.primaryMuscle} secondaryMuscles={exercise.secondaryMuscles} compact framed={false} />}
      />
    </section>
  );

  return (
    <StepGuideProvider steps={steps}>
      <RecentlyViewedTracker slug={exercise.slug} name={exercise.name} />
      {wantsAlternatives && <ScrollIntoViewOnLoad id="alternatives" />}

      <div className="mx-auto flex max-w-[1220px] flex-col gap-3.5 lg:grid lg:grid-cols-[500px_minmax(0,1fr)] lg:items-start lg:gap-x-9 lg:gap-y-4">
        {/* Header: back, name, + on phone; chips, name, Add to workout on desktop */}
        <header className="order-1 flex items-center gap-2.5 lg:col-start-2 lg:row-start-1 lg:items-start lg:gap-4">
          <Link
            href="/exercises"
            aria-label="Back to exercises"
            className="flex size-11 shrink-0 items-center justify-center rounded-[14px] border bg-card lg:hidden"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="mb-2 hidden flex-wrap gap-1.5 lg:flex">
              <Chip soft>{sectionLabel}</Chip>
              <Chip>{DIFFICULTY_LABELS[exercise.difficulty]}</Chip>
              {exercise.equipment.length > 0 && <Chip>{sentenceList(exercise.equipment.map((e) => EQUIPMENT_LABELS[e]))}</Chip>}
            </div>
            <h1 className="text-[19px] font-bold leading-tight lg:text-[34px]">{exercise.name}</h1>
          </div>
          {!replaceContext && (
            <>
              <AddToWorkoutDialog exerciseId={exercise.id} exerciseName={exercise.name} variant="icon" className="lg:hidden" />
              <AddToWorkoutDialog exerciseId={exercise.id} exerciseName={exercise.name} className="hidden lg:inline-flex" />
            </>
          )}
        </header>

        {/* Left column on desktop (pinned): picture and muscles */}
        <div className="contents lg:sticky lg:top-24 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-3.5">
          <StepPicture media={media} name={exercise.name} className="order-2 h-[230px] rounded-[22px] lg:h-[380px] lg:rounded-[26px]" />
          <StepDots className="order-3 lg:hidden" />
          <div className="order-4 lg:hidden">
            <StepCarousel />
          </div>
          <div className="order-[11] lg:order-last">{muscleTile}</div>
        </div>

        {/* Right column on desktop: tip, your numbers, steps, breathing, mistakes, safety, why, alternatives */}
        <div className="contents lg:col-start-2 lg:row-start-2 lg:flex lg:flex-col lg:gap-4">
          <p className="order-5 rounded-2xl bg-primary-soft px-3.5 py-3 text-[14.5px]">
            <span className="font-bold text-primary">Tip </span>
            {exercise.quickCue}
          </p>

          {userId && (
            <div className="order-6">
              <ExerciseNumbersStrip numbers={numbers} progressHref={`/progress/exercise/${exercise.slug}`} />
            </div>
          )}

          {steps.length > 0 && (
            <section aria-label="How to do it" className="order-7">
              <StepTimeline hasPoses={hasPoses} />
            </section>
          )}

          {exercise.breathing && (
            <p className="order-8 flex gap-2.5 rounded-2xl bg-secondary px-3.5 py-3 text-sm">
              <Wind className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span>
                <b>Breathing:</b> {exercise.breathing}
              </span>
            </p>
          )}

          {exercise.commonMistakes.length > 0 && (
            <section aria-labelledby="mistakes-title" className="order-9 flex flex-col gap-2.5">
              <h2 id="mistakes-title" className="mt-1 text-lg font-semibold">
                Common mistakes
              </h2>
              <ul className="flex flex-col gap-2.5">
                {exercise.commonMistakes.map((mistake, i) => (
                  <li key={i} className="flex gap-2.5 text-sm leading-snug">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-destructive-soft text-[13px] font-extrabold text-destructive" aria-hidden>
                      !
                    </span>
                    <span className="pt-0.5">{mistake}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {exercise.safetyNotes.length > 0 && (
            <div className="order-10 flex gap-2.5 rounded-2xl bg-warning-soft px-3.5 py-3 text-sm font-semibold text-warning-foreground" role="note">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              <ul className="flex flex-col gap-1.5">
                {exercise.safetyNotes.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          {hasWhy && (
            <section aria-labelledby="why-title" className="order-[12] flex flex-col gap-2.5">
              <h2 id="why-title" className="mt-1 text-lg font-semibold">
                Why this exercise
              </h2>
              {exercise.bestFor && (
                <p className="text-sm">
                  <b>Best for:</b> {exercise.bestFor}
                </p>
              )}
              {exercise.whyUseIt.length > 0 && (
                <ul className="flex flex-col gap-1.5">
                  {exercise.whyUseIt.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                      {point}
                    </li>
                  ))}
                </ul>
              )}
              {exercise.programmingContext && (
                <p className="text-sm text-muted-foreground">
                  <b className="text-foreground">When to use it:</b> {exercise.programmingContext}
                </p>
              )}
            </section>
          )}

          {substitutes.length > 0 && (
            <section id="alternatives" aria-labelledby="alternatives-title" className="order-[13] flex scroll-mt-24 flex-col gap-2.5">
              <h2 id="alternatives-title" className="mt-1 text-lg font-semibold">
                {wantsAlternatives ? "Can't use this equipment?" : "Alternatives"}
              </h2>
              <SubstitutesList candidates={substitutes} replaceContext={replaceContext} />
            </section>
          )}
        </div>
      </div>
    </StepGuideProvider>
  );
}
