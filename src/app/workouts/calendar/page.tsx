import type { Metadata } from "next";
import { endOfMonth, endOfWeek, isValid, startOfMonth, startOfWeek } from "date-fns";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { WorkoutCalendar } from "@/components/workout/WorkoutCalendar";

export const metadata: Metadata = {
  title: "Workout Calendar",
  robots: { index: false, follow: false },
};

function resolveMonth(monthParam: string | undefined): Date {
  if (monthParam) {
    const [year, month] = monthParam.split("-").map(Number);
    const candidate = new Date(year, (month || 1) - 1, 1);
    if (isValid(candidate)) return candidate;
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export default async function WorkoutCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month } = await searchParams;
  const session = await auth();
  const userId = session!.user.id;

  const monthDate = resolveMonth(month);
  const gridStart = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
  const gridEnd = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });

  const [scheduledWorkouts, sessions] = await Promise.all([
    prisma.workout.findMany({
      where: { userId, archivedAt: null, scheduledWeekdays: { isEmpty: false } },
      include: { exercises: { select: { targetSets: true, restSeconds: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.workoutSession.findMany({
      where: { userId, startedAt: { gte: gridStart, lte: gridEnd } },
      orderBy: { startedAt: "asc" },
      select: { id: true, workoutName: true, status: true, startedAt: true, completedAt: true },
    }),
  ]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Workout Calendar</h1>
      <WorkoutCalendar
        key={monthDate.toISOString()}
        monthISO={monthDate.toISOString()}
        todayISO={new Date().toISOString()}
        workouts={scheduledWorkouts.map((w) => ({
          id: w.id,
          name: w.name,
          scheduledWeekdays: w.scheduledWeekdays,
          exerciseCount: w.exercises.length,
          estimatedMinutes: estimateWorkoutMinutes(w.exercises),
        }))}
        sessions={sessions.map((s) => ({
          id: s.id,
          workoutName: s.workoutName,
          status: s.status,
          startedAt: s.startedAt.toISOString(),
          completedAt: s.completedAt?.toISOString() ?? null,
        }))}
      />
    </div>
  );
}
