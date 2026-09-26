import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { Clock, ListChecks, Weight } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatSet, volumeOfExercises } from "@/lib/exercises/trackingType";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const workoutSession = await prisma.workoutSession.findUnique({
    where: { id },
    select: { workoutName: true },
  });
  return {
    title: workoutSession ? `${workoutSession.workoutName} - History` : "Workout history",
    robots: { index: false, follow: false },
  };
}

export default async function HistoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const userId = session!.user.id;

  const workoutSession = await prisma.workoutSession.findUnique({
    where: { id },
    include: {
      exercises: {
        orderBy: { orderIndex: "asc" },
        include: {
          exercise: { select: { slug: true, primaryMuscle: true, trackingType: true } },
          setLogs: { orderBy: { setNumber: "asc" } },
        },
      },
    },
  });

  if (!workoutSession || workoutSession.userId !== userId) notFound();

  const totalVolume = volumeOfExercises(
    workoutSession.exercises.map((e) => ({ trackingType: e.exercise.trackingType, setLogs: e.setLogs }))
  );
  const totalSets = workoutSession.exercises.reduce((sum, e) => sum + e.setLogs.length, 0);

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-sm text-muted-foreground">
        {workoutSession.completedAt ? format(workoutSession.completedAt, "EEEE, d MMMM yyyy · h:mm a") : "In progress"}
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {workoutSession.workoutName}
      </h1>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <Card className="items-center gap-1 py-4">
          <Clock className="size-4.5 text-primary" aria-hidden />
          <p className="text-lg font-bold text-foreground">
            {workoutSession.durationSeconds ? Math.round(workoutSession.durationSeconds / 60) : "-"}
          </p>
          <p className="text-xs text-muted-foreground">minutes</p>
        </Card>
        <Card className="items-center gap-1 py-4">
          <ListChecks className="size-4.5 text-primary" aria-hidden />
          <p className="text-lg font-bold text-foreground">{totalSets}</p>
          <p className="text-xs text-muted-foreground">sets</p>
        </Card>
        <Card className="items-center gap-1 py-4">
          <Weight className="size-4.5 text-primary" aria-hidden />
          <p className="text-lg font-bold text-foreground">{totalVolume.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">kg volume</p>
        </Card>
      </div>

      <ul className="mt-6 flex flex-col gap-3">
        {workoutSession.exercises.map((e) => (
          <li key={e.id} className="rounded-xl border border-border bg-card p-3.5">
            <div className="flex items-center justify-between">
              <Link href={`/exercises/${e.exercise.slug}`} className="font-semibold text-foreground hover:text-primary">
                {e.exerciseName}
              </Link>
              <Badge variant="secondary">{MUSCLE_LABELS[e.exercise.primaryMuscle]}</Badge>
            </div>
            <ul className="mt-2 flex flex-col gap-0.5 text-sm text-foreground/80">
              {e.setLogs.map((set) => (
                <li key={set.id}>
                  Set {set.setNumber}: {formatSet(set, e.exercise.trackingType)}
                </li>
              ))}
              {e.setLogs.length === 0 && <li className="text-muted-foreground">No sets logged</li>}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
