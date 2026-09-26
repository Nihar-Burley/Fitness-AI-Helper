import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { Bricolage_Grotesque } from "next/font/google";
import {
  ChevronLeft,
  PlayCircle,
  TrendingUp,
  Wind,
  AlertTriangle,
  ShieldAlert,
  Dumbbell,
  Sparkles,
  ListChecks,
  Move,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { getExerciseBySlug, getAlgorithmicSubstitutes } from "@/lib/exercises/queries";
import { MuscleMap } from "@/components/muscle-map/MuscleMap";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddToWorkoutDialog } from "@/components/exercise/AddToWorkoutDialog";
import { SubstitutesList } from "@/components/exercise/SubstitutesList";
import { RecentlyViewedTracker } from "@/components/exercise/RecentlyViewedTracker";
import { MuscleIllustration } from "@/components/exercise/MuscleIllustration";
import { ExerciseHeroImage } from "@/components/exercise/ExerciseHeroImage";
import { ExerciseMovementDiagram } from "@/components/exercise/ExerciseMovementDiagram";
import { TargetMuscles } from "@/components/exercise/TargetMuscles";
import {
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  DIFFICULTY_LABELS,
  DIFFICULTY_BADGE_VARIANT,
  MOVEMENT_PATTERN_LABELS,
  SPLIT_LABELS,
} from "@/lib/exercises/taxonomy";
import { TRACKING_TYPE_LABELS } from "@/lib/exercises/trackingType";
import { CATEGORY_LABELS } from "@/lib/exercises/taxonomy";
import { cn } from "@/lib/utils";

// Same display face as the exercise cards, so the catalog and this page read as one product.
const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600", "700", "800"] });

function SectionHeading({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <h2 className={cn(display.className, "mb-3 flex items-center gap-2 text-base text-foreground")}>
      <Icon className="size-4.5 text-primary" aria-hidden />
      {children}
    </h2>
  );
}

/** Small-caps meta label, used for every field label on the page so the hierarchy between
 * "what this is" and "the value" is consistent from the hero down to the sidebar. */
function MetaLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{children}</p>;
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

/** One phase of the how-to as its own card. Giving Setup, Execution and Breathing a visible
 * container each stops them reading as one continuous run of numbered steps - the numbering
 * restarts per phase, so without the separation "step 1" appears three times on one screen
 * with nothing explaining why. `count` surfaces how long a phase is before you start reading. */
function HowToCard({
  icon: Icon,
  title,
  count,
  children,
}: {
  icon: LucideIcon;
  title: string;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Icon className="size-4 text-primary" aria-hidden />
          </span>
          <h2 className={cn(display.className, "flex-1 text-base text-foreground")}>{title}</h2>
          {typeof count === "number" && count > 0 && (
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {count} {count === 1 ? "step" : "steps"}
            </span>
          )}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

const TABS_LIST_CLASS = "h-auto w-full justify-start gap-6 rounded-none border-b border-border bg-transparent p-0";
const TAB_TRIGGER_CLASS =
  "flex-none rounded-none border-b-2 border-transparent px-0.5 pb-3 text-muted-foreground shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const exercise = await getExerciseBySlug(slug);
  if (!exercise) return { title: "Exercise not found" };

  return {
    title: exercise.name,
    description: exercise.quickCue || exercise.description.slice(0, 155),
  };
}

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

  const curatedSubstitutes = exercise.substitutesFrom.map((s) => s.toExercise);
  const substitutes =
    curatedSubstitutes.length > 0 ? curatedSubstitutes : await getAlgorithmicSubstitutes(exercise.id);

  const replaceContext = replaceIn && at ? { workoutId: replaceIn, workoutExerciseId: at } : undefined;
  const videoMedia = exercise.media.find((m) => m.kind === "LOOP_VIDEO" || m.kind === "GIF");
  const imageMedia = exercise.media.find((m) => m.kind === "IMAGE");
  const illustration = exercise.media.find((m) => m.kind === "MUSCLE_ILLUSTRATION");
  const hasAlternatives = substitutes.length > 0;
  // Arriving here to swap out an exercise mid-workout means Alternatives is the only thing that
  // matters right now - defaulting to it skips past Overview/How To instead of burying the one
  // thing the user came here for at the bottom of a tab they'd have to switch to anyway.
  // `tab=alternatives` (from Gym Mode's "Substitute" link, which has no replace-in-template
  // context to offer) requests the same default without implying a working Replace action -
  // `replaceContext` below is what actually renders that button.
  const wantsAlternativesTab = tab === "alternatives" || Boolean(replaceContext);
  const defaultTab = wantsAlternativesTab && hasAlternatives ? "alternatives" : "overview";

  const quickStats: { label: string; value: string }[] = [
    {
      label: "Category",
      value: exercise.category === "STRENGTH" ? SPLIT_LABELS[exercise.splitCategory] : CATEGORY_LABELS[exercise.category],
    },
    { label: "Equipment", value: exercise.equipment.map((e) => EQUIPMENT_LABELS[e]).join(", ") },
    { label: "Difficulty", value: DIFFICULTY_LABELS[exercise.difficulty] },
    { label: "Movement", value: MOVEMENT_PATTERN_LABELS[exercise.movementPattern] },
    { label: "Tracked by", value: TRACKING_TYPE_LABELS[exercise.trackingType] },
    { label: "Primary muscle", value: MUSCLE_LABELS[exercise.primaryMuscle] },
    ...(exercise.secondaryMuscles.length > 0
      ? [{ label: "Secondary muscles", value: exercise.secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(", ") }]
      : []),
  ];

  return (
    <div className="mx-auto max-w-5xl pb-28 md:pb-10">
      <RecentlyViewedTracker slug={exercise.slug} name={exercise.name} />

      <Link
        href="/exercises"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to Exercises
      </Link>

      {/* Editorial hero - the demo clip is the backdrop, the name sits on it. Same language as
          the exercise cards in the catalog, so arriving here feels like the card opening up
          rather than landing on an unrelated layout. */}
      <section className="relative mb-6 overflow-hidden rounded-2xl bg-muted">
        <div className="h-60 w-full sm:h-72">
          {videoMedia ? (
            <video
              src={videoMedia.url}
              poster={videoMedia.posterUrl ?? undefined}
              autoPlay
              loop
              muted
              playsInline
              className="size-full object-cover"
            />
          ) : imageMedia ? (
            <ExerciseHeroImage
              peakUrl={imageMedia.url}
              startUrl={imageMedia.secondaryUrl}
              alt={`${exercise.name} — exercise demonstration`}
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-muted to-muted/40 text-muted-foreground">
              <PlayCircle className="size-10" aria-hidden />
              <p className="text-xs">Demonstration video coming soon</p>
            </div>
          )}
        </div>

        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.25) 45%, transparent 75%)" }}
        />

        <div className="absolute inset-x-5 bottom-5 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="solid">{SPLIT_LABELS[exercise.splitCategory]}</Badge>
            <Badge variant={DIFFICULTY_BADGE_VARIANT[exercise.difficulty]}>
              {DIFFICULTY_LABELS[exercise.difficulty]}
            </Badge>
          </div>
          <h1 className={cn(display.className, "text-3xl leading-tight text-white drop-shadow-sm sm:text-4xl")}>
            {exercise.name}
          </h1>
          {session?.user && (
            <Link
              href={`/progress/exercise/${exercise.slug}`}
              className="flex w-fit items-center gap-1 text-xs font-medium text-white/80 transition-colors hover:text-white"
            >
              <TrendingUp className="size-3.5" aria-hidden />
              My progress
            </Link>
          )}
        </div>
      </section>

      <div className="mb-6 flex items-center gap-2.5 rounded-xl bg-primary/10 px-4 py-3.5">
        <Zap className="size-4.5 shrink-0 text-primary" aria-hidden />
        <p className="text-sm font-semibold text-foreground">{exercise.quickCue}</p>
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_320px] lg:items-start lg:gap-8">
        <div>
          <Tabs defaultValue={defaultTab}>
            <TabsList className={TABS_LIST_CLASS}>
              <TabsTrigger value="overview" className={TAB_TRIGGER_CLASS}>
                Overview
              </TabsTrigger>
              <TabsTrigger value="howto" className={TAB_TRIGGER_CLASS}>
                How To
              </TabsTrigger>
              {hasAlternatives && (
                <TabsTrigger value="alternatives" className={TAB_TRIGGER_CLASS}>
                  Alternatives
                </TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="overview" className="flex flex-col gap-8 pt-6">
              <section className="grid gap-8 sm:grid-cols-2">
                <div className="flex flex-col gap-3">
                  {/* 3D and 2D are one component with a view toggle - the 2D diagrams stay
                      server-rendered and are passed in as a slot. */}
                  <TargetMuscles
                    primaryMuscle={exercise.primaryMuscle}
                    secondaryMuscles={exercise.secondaryMuscles}
                    modelUrl="/models/anatomy-transformed.glb"
                    twoD={
                      <>
                        {illustration && (
                          <div className="w-full px-4">
                            <MuscleIllustration url={illustration.url} exerciseName={exercise.name} />
                          </div>
                        )}
                        <MuscleMap
                          primaryMuscle={exercise.primaryMuscle}
                          secondaryMuscles={exercise.secondaryMuscles}
                        />
                      </>
                    }
                  />
                </div>

                <div className="flex flex-col gap-3">
                  <MetaLabel>
                    <span className="inline-flex items-center gap-1.5">
                      <Move className="size-3.5" aria-hidden />
                      Movement
                    </span>
                  </MetaLabel>
                  <ExerciseMovementDiagram movementPattern={exercise.movementPattern} equipment={exercise.equipment} />
                </div>
              </section>

              {(exercise.whyThisExercise || exercise.bestFor || exercise.whyUseIt.length > 0) && (
                <section>
                  <SectionHeading icon={Sparkles}>Why this exercise?</SectionHeading>
                  <div className="flex flex-col gap-4 text-sm">
                    {exercise.bestFor && (
                      <div>
                        <MetaLabel>Best for</MetaLabel>
                        <p className="mt-1 font-medium text-foreground">{exercise.bestFor}</p>
                      </div>
                    )}
                    {exercise.whyUseIt.length > 0 && (
                      <div>
                        <MetaLabel>What you get</MetaLabel>
                        <ul className="mt-1.5 flex flex-col gap-1.5">
                          {exercise.whyUseIt.map((point) => (
                            <li key={point} className="flex items-start gap-2.5 text-foreground/90">
                              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                              <span className="leading-relaxed">{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {(exercise.programmingContext || substitutes[0]) && (
                      <div className="grid gap-4 border-t border-border/50 pt-4 sm:grid-cols-2">
                        {exercise.programmingContext && (
                          <div>
                            <MetaLabel>When to use it</MetaLabel>
                            <p className="mt-1 text-foreground">{exercise.programmingContext}</p>
                          </div>
                        )}
                        {substitutes[0] && (
                          <div>
                            <MetaLabel>Suggested alternative</MetaLabel>
                            <Link
                              href={`/exercises/${substitutes[0].slug}`}
                              className="mt-1 inline-block font-medium text-primary hover:underline"
                            >
                              {substitutes[0].name}
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              )}

              <section className="grid gap-6 border-t border-border/50 pt-6 sm:grid-cols-2">
                <div>
                  <MetaLabel>Equipment</MetaLabel>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {exercise.equipment.map((e) => (
                      <Badge key={e} variant="secondary">
                        {EQUIPMENT_LABELS[e]}
                      </Badge>
                    ))}
                  </div>
                </div>

                {exercise.secondaryMuscles.length > 0 && (
                  <div>
                    <MetaLabel>Secondary muscles</MetaLabel>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {exercise.secondaryMuscles.map((m) => (
                        <Badge key={m} variant="secondary">
                          {MUSCLE_LABELS[m]}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </TabsContent>

            <TabsContent value="howto" className="flex flex-col gap-4 pt-6">
              <HowToCard icon={ListChecks} title="Setup" count={exercise.setupSteps.length}>
                <StepList steps={exercise.setupSteps} />
              </HowToCard>

              <HowToCard icon={Dumbbell} title="Execution" count={exercise.executionSteps.length}>
                <StepList steps={exercise.executionSteps} />
              </HowToCard>

              <HowToCard icon={Wind} title="Breathing">
                <p className="text-sm leading-relaxed text-foreground/90">{exercise.breathing}</p>
              </HowToCard>

              <HowToCard icon={AlertTriangle} title="Common mistakes">
                <ul className="flex flex-col gap-2.5">
                  {exercise.commonMistakes.map((mistake, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-foreground/90">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive/70" aria-hidden />
                      <span className="leading-relaxed">{mistake}</span>
                    </li>
                  ))}
                </ul>
              </HowToCard>

              {exercise.safetyNotes.length > 0 && (
                <Card className="gap-0 border-warning/30 bg-warning/10 py-0">
                  <CardContent className="flex flex-col gap-4 p-5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-warning/20">
                        <ShieldAlert className="size-4 text-warning-foreground" aria-hidden />
                      </span>
                      <h2 className={cn(display.className, "text-base text-warning-foreground")}>Safety notes</h2>
                    </div>
                    <ul className="flex flex-col gap-2.5">
                      {exercise.safetyNotes.map((note, i) => (
                        <li key={i} className="flex items-start gap-3 text-sm text-warning-foreground/90">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-warning-foreground/60" aria-hidden />
                          <span className="leading-relaxed">{note}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {hasAlternatives && (
              <TabsContent value="alternatives" className="pt-6">
                <SectionHeading icon={Dumbbell}>
                  {wantsAlternativesTab ? "Can't use this equipment?" : "Alternatives"}
                </SectionHeading>
                <SubstitutesList candidates={substitutes} replaceContext={replaceContext} />
              </TabsContent>
            )}
          </Tabs>
        </div>

        <aside className="hidden lg:sticky lg:top-24 lg:block">
          <div className="rounded-xl bg-card p-4">
            <MetaLabel>Quick stats</MetaLabel>
            <dl className="mt-3 flex flex-col">
              {quickStats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex items-baseline justify-between gap-3 border-b border-border/40 py-2.5 text-sm last:border-b-0 last:pb-0"
                >
                  <dt className="shrink-0 text-muted-foreground">{stat.label}</dt>
                  <dd className="text-right font-medium text-foreground">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {!replaceContext && (
            <div className="mt-4">
              <AddToWorkoutDialog exerciseId={exercise.id} exerciseName={exercise.name} />
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Adds this exercise to any workout you choose
              </p>
            </div>
          )}
        </aside>
      </div>

      {!replaceContext && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-border bg-background/95 p-3 backdrop-blur-lg md:static md:mt-8 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none lg:hidden">
          <div className="mx-auto max-w-5xl">
            <AddToWorkoutDialog exerciseId={exercise.id} exerciseName={exercise.name} />
          </div>
        </div>
      )}
    </div>
  );
}