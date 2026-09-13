import Link from "next/link";
import { format } from "date-fns";
import { History as HistoryIcon, XCircle } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateVolume } from "@/lib/progress/calculations";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Workout History</h1>

      {sessions.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="No workout history yet"
          description="Complete a workout to see it here."
          action={
            <Button asChild>
              <Link href="/workouts">Go to my workouts</Link>
            </Button>
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {sessions.map((s, i) => {
            const volume = calculateVolume(s.exercises.flatMap((e) => e.setLogs));
            return (
              <li
                key={s.id}
                className="animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-backwards"
                style={{ animationDelay: `${Math.min(i, 12) * 30}ms`, animationDuration: "260ms" }}
              >
                <Link
                  href={`/history/${s.id}`}
                  className="flex items-center justify-between rounded-xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-foreground">{s.workoutName}</p>
                      {s.status === "ABANDONED" && (
                        <Badge variant="secondary" className="text-muted-foreground">
                          <XCircle className="size-3" /> Abandoned
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {s.completedAt ? format(s.completedAt, "d MMM yyyy") : "-"} &middot;{" "}
                      {s.durationSeconds ? `${Math.round(s.durationSeconds / 60)} min` : "-"} &middot;{" "}
                      {s.exercises.length} exercises
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-foreground">{volume.toLocaleString()} kg</p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
