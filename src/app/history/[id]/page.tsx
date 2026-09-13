import { notFound } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateVolume } from "@/lib/progress/calculations";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
import { Badge } from "@/components/ui/Badge";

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
          exercise: { select: { slug: true, primaryMuscle: true } },
          setLogs: { orderBy: { setNumber: "asc" } },
        },
      },
    },
  });

  if (!workoutSession || workoutSession.userId !== userId) notFound();

  const totalVolume = calculateVolume(workoutSession.exercises.flatMap((e) => e.setLogs));
  const totalSets = workoutSession.exercises.reduce((sum, e) => sum + e.setLogs.length, 0);

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {workoutSession.completedAt ? format(workoutSession.completedAt, "EEEE, d MMMM yyyy · h:mm a") : "In progress"}
      </p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{workoutSession.workoutName}</h1>

      <div className="mt-3 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            {workoutSession.durationSeconds ? Math.round(workoutSession.durationSeconds / 60) : "-"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">minutes</p>
        </div>
        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <p className="text-lg font-bold text-slate-900 dark:text-white">{totalSets}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">sets</p>
        </div>
        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <p className="text-lg font-bold text-slate-900 dark:text-white">{totalVolume.toLocaleString()}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">kg volume</p>
        </div>
      </div>

      <ul className="mt-6 flex flex-col gap-3">
        {workoutSession.exercises.map((e) => (
          <li key={e.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <Link href={`/exercises/${e.exercise.slug}`} className="font-semibold text-slate-900 hover:text-orange-700 dark:text-white">
                {e.exerciseName}
              </Link>
              <Badge>{MUSCLE_LABELS[e.exercise.primaryMuscle]}</Badge>
            </div>
            <ul className="mt-2 flex flex-col gap-0.5 text-sm text-slate-700 dark:text-slate-300">
              {e.setLogs.map((set) => (
                <li key={set.id}>
                  Set {set.setNumber}: {set.weight} kg × {set.reps}
                </li>
              ))}
              {e.setLogs.length === 0 && <li className="text-slate-400">No sets logged</li>}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
