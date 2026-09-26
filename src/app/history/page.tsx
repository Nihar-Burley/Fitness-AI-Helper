import Link from "next/link";
import type { Metadata } from "next";
import { format, startOfWeek, subWeeks } from "date-fns";
import { History as HistoryIcon, XCircle } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { TrackingType } from "@prisma/client";
import { volumeOfExercises } from "@/lib/exercises/trackingType";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TiltCard } from "@/components/ui/tilt-card";
import { UnfinishedWorkoutCard } from "@/components/workout/UnfinishedWorkoutCard";
import { finalizeStaleSessions, getActiveSession } from "@/lib/workouts/unfinishedSessions";

type HistorySession = {
  id: string;
  workoutName: string;
  status: string;
  completedAt: Date | null;
  durationSeconds: number | null;
  exercises: { setLogs: { weight: number; reps: number }[]; exercise: { trackingType: TrackingType } }[];
};

function groupLabel(completedAt: Date | null, thisWeekStart: Date, lastWeekStart: Date): string {
  if (!completedAt) return "Earlier";
  if (completedAt >= thisWeekStart) return "This week";
  if (completedAt >= lastWeekStart) return "Last week";
  return "Earlier";
}

function groupSessions(sessions: HistorySession[]): { label: string; items: HistorySession[] }[] {
  const now = new Date();
  const thisWeekStart = startOfWeek(now, { weekStartsOn: 1 });
  const lastWeekStart = subWeeks(thisWeekStart, 1);

  const groups: { label: string; items: HistorySession[] }[] = [];
  for (const session of sessions) {
    const label = groupLabel(session.completedAt, thisWeekStart, lastWeekStart);
    const current = groups[groups.length - 1];
    if (current && current.label === label) current.items.push(session);
    else groups.push({ label, items: [session] });
  }
  return groups;
}

export const metadata: Metadata = {
  title: "Workout History",
  robots: { index: false, follow: false },
};

export default async function HistoryPage() {
  const session = await auth();
  const userId = session!.user.id;
  await finalizeStaleSessions(userId);
  const activeSession = await getActiveSession(userId);

  const sessions = await prisma.workoutSession.findMany({
    where: { userId, status: { in: ["COMPLETED", "ABANDONED"] } },
    orderBy: { completedAt: "desc" },
    take: 50,
    include: { exercises: { include: { setLogs: true, exercise: { select: { trackingType: true } } } } },
  });
  const groups = groupSessions(sessions);
  const staggerIndexById = new Map(sessions.map((s, i) => [s.id, i]));

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Workout History</h1>
      {activeSession && <UnfinishedWorkoutCard session={activeSession} />}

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
        groups.map((group) => (
          <section key={group.label} className="mb-6">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {group.label}
            </h2>
            <ul className="flex flex-col gap-3">
              {group.items.map((s) => {
                const volume = volumeOfExercises(
                  s.exercises.map((e) => ({ trackingType: e.exercise.trackingType, setLogs: e.setLogs }))
                );
                const delay = Math.min(staggerIndexById.get(s.id) ?? 0, 12) * 30;
                return (
                  <li
                    key={s.id}
                    className="animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-backwards"
                    style={{ animationDelay: `${delay}ms`, animationDuration: "260ms" }}
                  >
                    <TiltCard maxTilt={3}>
                      <Link
                        href={`/history/${s.id}`}
                        className="card-interactive flex items-center justify-between rounded-xl border border-border bg-card p-4"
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
                    </TiltCard>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
