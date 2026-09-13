import Link from "next/link";
import { Play } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getProgressOverview } from "@/lib/progress/overview";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { HomeSearchBar } from "@/components/home/HomeSearchBar";
import { QuickMuscleCategories } from "@/components/home/QuickMuscleCategories";
import { RecentExercisesList } from "@/components/home/RecentExercisesList";
import { LinkButton } from "@/components/ui/Button";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function Home() {
  const session = await auth();

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-xl py-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-orange-600 dark:text-orange-400">
          See it. Learn it. Lift it. Track it.
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
          The fastest visual exercise companion for the gym
        </h1>
        <div className="mt-6 text-left">
          <HomeSearchBar />
        </div>
        <div className="mt-6 text-left">
          <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">What are you training today?</h2>
          <QuickMuscleCategories />
        </div>
        <div className="mt-8 flex flex-col items-center gap-3">
          <LinkButton href="/register" size="lg" className="w-full max-w-xs">
            Create a free account
          </LinkButton>
          <Link href="/exercises" className="text-sm text-slate-500 hover:underline dark:text-slate-400">
            Continue browsing as a guest
          </Link>
        </div>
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
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        {greeting()}, {session.user.name?.split(" ")[0] ?? "there"}
      </h1>

      <div className="mt-4">
        <HomeSearchBar />
      </div>

      {nextWorkout && nextWorkout.exercises.length > 0 && (
        <section className="mt-6 rounded-xl bg-slate-900 p-4 text-white dark:bg-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wide text-orange-400">Next up</p>
          <p className="mt-1 text-xl font-bold">{nextWorkout.name}</p>
          <p className="text-sm text-slate-300">
            {nextWorkout.exercises.length} exercises · ~{estimateWorkoutMinutes(nextWorkout.exercises)} min
          </p>
          <LinkButton href={`/workouts/${nextWorkout.id}`} variant="secondary" className="mt-3">
            <Play className="size-4" aria-hidden />
            View Workout
          </LinkButton>
        </section>
      )}

      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Quick Exercises</h2>
        <QuickMuscleCategories />
      </section>

      <RecentExercisesList />

      {overview.completedWorkouts > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Progress</h2>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 p-3 text-center dark:border-slate-800">
              <p className="text-lg font-bold text-slate-900 dark:text-white">{overview.workoutsLast30Days}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">workouts (30d)</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 text-center dark:border-slate-800">
              <p className="text-lg font-bold text-slate-900 dark:text-white">{overview.recentPrs.length}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">recent PRs</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 text-center dark:border-slate-800">
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {volumeChangePct === null ? "-" : `${volumeChangePct > 0 ? "+" : ""}${volumeChangePct}%`}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">volume vs last wk</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
