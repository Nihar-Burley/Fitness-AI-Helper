import { Trophy, Dumbbell, CalendarCheck, Flame } from "lucide-react";
import { format } from "date-fns";
import { auth } from "@/lib/auth";
import { getProgressOverview } from "@/lib/progress/overview";
import { VolumeChart } from "@/components/progress/VolumeChart";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";

export default async function ProgressPage() {
  const session = await auth();
  const userId = session!.user.id;
  const overview = await getProgressOverview(userId);

  return (
    <div>
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Progress</h1>

      <div className="grid grid-cols-3 gap-3">
        <Card className="items-center gap-1 py-4 text-center">
          <CalendarCheck className="size-4.5 text-primary" aria-hidden />
          <p className="text-xl font-bold text-foreground">{overview.completedWorkouts}</p>
          <p className="text-xs text-muted-foreground">workouts</p>
        </Card>
        <Card className="items-center gap-1 py-4 text-center">
          <Flame className="size-4.5 text-primary" aria-hidden />
          <p className="text-xl font-bold text-foreground">{overview.workoutsLast30Days}</p>
          <p className="text-xs text-muted-foreground">last 30 days</p>
        </Card>
        <Card className="items-center gap-1 py-4 text-center">
          <Dumbbell className="size-4.5 text-primary" aria-hidden />
          <p className="text-xl font-bold text-foreground">{overview.totalVolumeAllTime.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">kg lifted</p>
        </Card>
      </div>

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
              <li
                key={pr.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 gym:text-amber-400">
                    <Trophy className="size-4.5" aria-hidden />
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">{pr.exerciseName}</p>
                    <p className="text-sm text-muted-foreground">
                      {pr.weight} kg &times; {pr.reps} &middot; Est. 1RM {pr.estimated1RM} kg
                    </p>
                  </div>
                </div>
                <p className="shrink-0 text-xs text-muted-foreground">{format(pr.achievedAt, "d MMM")}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
