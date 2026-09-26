import type { Metadata } from "next";
import Link from "next/link";
import { Trophy, Dumbbell, CalendarCheck, Flame, TrendingUp } from "lucide-react";
import { format } from "date-fns";
import { auth } from "@/lib/auth";
import { getProgressOverview } from "@/lib/progress/overview";
import { formatSet } from "@/lib/exercises/trackingType";
import { VolumeChart } from "@/components/progress/VolumeChart";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TiltCard } from "@/components/ui/tilt-card";
import { UnfinishedWorkoutCard } from "@/components/workout/UnfinishedWorkoutCard";
import { finalizeStaleSessions, getActiveSession } from "@/lib/workouts/unfinishedSessions";

export const metadata: Metadata = {
  title: "Progress",
  robots: { index: false, follow: false },
};

export default async function ProgressPage() {
  const session = await auth();
  const userId = session!.user.id;
  await finalizeStaleSessions(userId);
  const [overview, activeSession] = await Promise.all([getProgressOverview(userId), getActiveSession(userId)]);

  if (overview.completedWorkouts === 0) {
    return (
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Progress</h1>
        {activeSession && <UnfinishedWorkoutCard session={activeSession} />}
        <EmptyState
          icon={TrendingUp}
          title="No progress yet"
          description="Complete your first workout to start tracking volume, personal records, and strength trends here."
          action={
            <Button asChild>
              <Link href="/workouts">Go to my workouts</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Progress</h1>
      {activeSession && <UnfinishedWorkoutCard session={activeSession} />}

      <Card className="grid grid-cols-3 divide-x divide-border py-0">
        <div className="flex flex-col items-center gap-1 px-3 py-4 text-center">
          <CalendarCheck className="size-4.5 text-primary" aria-hidden />
          <p className="text-xl font-bold text-foreground">{overview.completedWorkouts}</p>
          <p className="text-xs text-muted-foreground">workouts</p>
        </div>
        <div className="flex flex-col items-center gap-1 px-3 py-4 text-center">
          <Flame className="size-4.5 text-primary" aria-hidden />
          <p className="text-xl font-bold text-foreground">{overview.workoutsLast30Days}</p>
          <p className="text-xs text-muted-foreground">last 30 days</p>
        </div>
        <div className="flex flex-col items-center gap-1 px-3 py-4 text-center">
          <Dumbbell className="size-4.5 text-primary" aria-hidden />
          <p className="text-xl font-bold text-foreground">{overview.totalVolumeAllTime.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">kg lifted</p>
        </div>
      </Card>

      <section className="mt-6">
        <h2 className="mb-3 text-lg font-semibold text-foreground">Weekly Volume</h2>
        <VolumeChart data={overview.weeklyPoints} />
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-lg font-semibold text-foreground">Recent PRs</h2>
        {overview.recentPrs.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No PRs yet"
            description="Personal records appear here automatically as you log heavier or higher-rep sets."
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {overview.recentPrs.map((pr) => (
              <li key={pr.id}>
                <TiltCard maxTilt={4}>
                  <Link
                    href={`/progress/exercise/${pr.exerciseSlug}`}
                    className="card-interactive flex items-center justify-between gap-3 rounded-xl border border-highlight/30 bg-highlight/10 p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-highlight/20 text-highlight">
                        <Trophy className="size-4.5" aria-hidden />
                      </span>
                      <div>
                        <p className="font-semibold text-foreground">{pr.exerciseName}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatSet(pr, pr.trackingType)}
                          {pr.trackingType === "WEIGHT_REPS" && <> &middot; Est. 1RM {pr.estimated1RM} kg</>}
                        </p>
                      </div>
                    </div>
                    <p className="shrink-0 text-xs text-muted-foreground">{format(pr.achievedAt, "d MMM")}</p>
                  </Link>
                </TiltCard>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
