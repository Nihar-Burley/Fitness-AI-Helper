import Link from "next/link";
import { Play, Trophy, TrendingUp, Flame } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getProgressOverview } from "@/lib/progress/overview";
import { getLandingStats } from "@/lib/exercises/queries";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { HomeSearchBar } from "@/components/home/HomeSearchBar";
import { QuickMuscleCategories } from "@/components/home/QuickMuscleCategories";
import { RecentExercisesList } from "@/components/home/RecentExercisesList";
import { HeroBackground } from "@/components/home/HeroBackground";
import { HeroVisual } from "@/components/home/HeroVisual";
import { FeatureHighlights } from "@/components/home/FeatureHighlights";
import { HowItWorks } from "@/components/home/HowItWorks";
import { StatsBand } from "@/components/home/StatsBand";
import { LandingFooter } from "@/components/home/LandingFooter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function Home() {
  const session = await auth();

  if (!session?.user) {
    const stats = await getLandingStats();

    return (
      <div className="relative">
        <HeroBackground />

        <div className="grid grid-cols-1 items-center gap-10 py-6 sm:py-12 lg:grid-cols-2 lg:gap-8">
          <div className="text-center lg:text-left">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">
              See it. Learn it. Lift it. Track it.
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              The fastest <span className="text-gradient-brand">visual</span> exercise companion
              for the gym
            </h1>
            <p className="mx-auto mt-3 max-w-md text-balance text-muted-foreground lg:mx-0">
              Find any exercise, see exactly what it targets, and log your lift in seconds -
              built for standing between sets, not scrolling on the couch.
            </p>

            <div className="mx-auto mt-8 max-w-md text-left lg:mx-0">
              <HomeSearchBar />
            </div>

            <div className="mt-10 flex flex-col items-center gap-3 lg:items-start">
              <Button asChild size="lg" className="w-full max-w-xs">
                <Link href="/register">Create a free account</Link>
              </Button>
              <Link href="/exercises" className="text-sm text-muted-foreground hover:text-foreground hover:underline">
                Continue browsing as a guest
              </Link>
            </div>
          </div>

          <div className="hidden lg:block">
            <HeroVisual />
          </div>
        </div>

        <Reveal className="mt-4" distance={16}>
          <h2 className="mb-3 text-center text-lg font-semibold text-foreground lg:text-left">
            What are you training today?
          </h2>
          <QuickMuscleCategories />
        </Reveal>

        <FeatureHighlights />
        <HowItWorks />
        <StatsBand stats={stats} />

        <Reveal className="mt-20 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Ready to lift smarter?
          </h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">
            Free to start. No credit card, no forced sign-up just to browse the library.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="w-full max-w-xs sm:w-auto">
              <Link href="/register">Create a free account</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full max-w-xs sm:w-auto">
              <Link href="/exercises">Browse exercises</Link>
            </Button>
          </div>
        </Reveal>

        <LandingFooter />
      </div>
    );
  }

  const userId = session.user.id;
  const [nextWorkout, overview] = await Promise.all([
    prisma.workout.findFirst({
      where: { userId, archivedAt: null },
      orderBy: { updatedAt: "desc" },
      include: { exercises: { select: { targetSets: true, restSeconds: true } } },
    }),
    getProgressOverview(userId),
  ]);

  const currentWeek = overview.weeklyPoints[overview.weeklyPoints.length - 1];
  const previousWeek = overview.weeklyPoints[overview.weeklyPoints.length - 2];
  const volumeChangePct =
    previousWeek && previousWeek.volume > 0
      ? Math.round(((currentWeek.volume - previousWeek.volume) / previousWeek.volume) * 100)
      : null;

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {greeting()}, {session.user.name?.split(" ")[0] ?? "there"}
      </h1>

      <div className="mt-4">
        <HomeSearchBar />
      </div>

      {nextWorkout && nextWorkout.exercises.length > 0 && (
        <Card className="relative mt-6 overflow-hidden border-0 bg-gradient-to-br from-neutral-900 via-neutral-900 to-neutral-800 py-6 text-white shadow-lg shadow-black/10">
          <div className="absolute -right-10 -top-10 size-40 rounded-full bg-primary/25 blur-3xl" aria-hidden />
          <div className="relative px-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Next up</p>
            <p className="mt-1 text-xl font-bold">{nextWorkout.name}</p>
            <p className="text-sm text-neutral-300">
              {nextWorkout.exercises.length} exercises &middot; ~{estimateWorkoutMinutes(nextWorkout.exercises)} min
            </p>
            <Button asChild variant="secondary" className="mt-4">
              <Link href={`/workouts/${nextWorkout.id}`}>
                <Play className="size-4" aria-hidden />
                View Workout
              </Link>
            </Button>
          </div>
        </Card>
      )}

      <section className="mt-6">
        <h2 className="mb-3 text-lg font-semibold text-foreground">Quick Exercises</h2>
        <QuickMuscleCategories />
      </section>

      <RecentExercisesList />

      {overview.completedWorkouts > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold text-foreground">Progress</h2>
          <div className="grid grid-cols-3 gap-3">
            <Card className="items-center gap-1 py-4 text-center">
              <Flame className="size-4.5 text-primary" aria-hidden />
              <p className="text-lg font-bold text-foreground">{overview.workoutsLast30Days}</p>
              <p className="text-xs text-muted-foreground">workouts (30d)</p>
            </Card>
            <Card className="items-center gap-1 py-4 text-center">
              <Trophy className="size-4.5 text-primary" aria-hidden />
              <p className="text-lg font-bold text-foreground">{overview.recentPrs.length}</p>
              <p className="text-xs text-muted-foreground">recent PRs</p>
            </Card>
            <Card className="items-center gap-1 py-4 text-center">
              <TrendingUp className="size-4.5 text-primary" aria-hidden />
              <p className="text-lg font-bold text-foreground">
                {volumeChangePct === null ? "-" : `${volumeChangePct > 0 ? "+" : ""}${volumeChangePct}%`}
              </p>
              <p className="text-xs text-muted-foreground">volume vs last wk</p>
            </Card>
          </div>
        </section>
      )}
    </div>
  );
}
