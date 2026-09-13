import Link from "next/link";
import { format } from "date-fns";
import { History as HistoryIcon } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateVolume } from "@/lib/progress/calculations";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/Button";

export default async function HistoryPage() {
  const session = await auth();
  const userId = session!.user.id;

  const sessions = await prisma.workoutSession.findMany({
    where: { userId, status: { in: ["COMPLETED", "ABANDONED"] } },
    orderBy: { completedAt: "desc" },
    take: 50,
    include: { exercises: { include: { setLogs: true } } },
  });

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-slate-900 dark:text-white">Workout History</h1>

      {sessions.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="No workout history yet"
          description="Complete a workout to see it here."
          action={<LinkButton href="/workouts">Go to my workouts</LinkButton>}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {sessions.map((s) => {
            const volume = calculateVolume(s.exercises.flatMap((e) => e.setLogs));
            return (
              <li key={s.id}>
                <Link
                  href={`/history/${s.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{s.workoutName}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {s.completedAt ? format(s.completedAt, "d MMM yyyy") : "-"} ·{" "}
                      {s.durationSeconds ? `${Math.round(s.durationSeconds / 60)} min` : "-"} ·{" "}
                      {s.exercises.length} exercises
                      {s.status === "ABANDONED" ? " · Abandoned" : ""}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {volume.toLocaleString()} kg
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
