import { Trophy } from "lucide-react";
import { format } from "date-fns";
import { auth } from "@/lib/auth";
import { getProgressOverview } from "@/lib/progress/overview";
import { VolumeChart } from "@/components/progress/VolumeChart";
import { EmptyState } from "@/components/ui/EmptyState";

export default async function ProgressPage() {
  const session = await auth();
  const userId = session!.user.id;
  const overview = await getProgressOverview(userId);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-slate-900 dark:text-white">Progress</h1>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 p-3 text-center dark:border-slate-800">
          <p className="text-xl font-bold text-slate-900 dark:text-white">{overview.completedWorkouts}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">workouts</p>
        </div>
        <div className="rounded-xl border border-slate-200 p-3 text-center dark:border-slate-800">
          <p className="text-xl font-bold text-slate-900 dark:text-white">{overview.workoutsLast30Days}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">last 30 days</p>
        </div>
        <div className="rounded-xl border border-slate-200 p-3 text-center dark:border-slate-800">
          <p className="text-xl font-bold text-slate-900 dark:text-white">
            {overview.totalVolumeAllTime.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">kg lifted</p>
        </div>
      </div>

      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Weekly Volume</h2>
        <VolumeChart data={overview.weeklyPoints} />
      </section>

      <section className="mt-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Recent PRs</h2>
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
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">🏆 {pr.exerciseName}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {pr.weight} kg × {pr.reps} · Est. 1RM {pr.estimated1RM} kg
                  </p>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{format(pr.achievedAt, "d MMM")}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
