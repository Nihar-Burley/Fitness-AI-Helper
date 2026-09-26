import Link from "next/link";
import type { Metadata } from "next";
import { CalendarDays, ClipboardList, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Magnetic } from "@/components/ui/magnetic";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { WorkoutListItem } from "@/components/workout/WorkoutListItem";
import { workoutOrigin } from "@/lib/workouts/templates";

export const metadata: Metadata = {
  title: "My Workouts",
  robots: { index: false, follow: false },
};

export default async function WorkoutsPage() {
  const session = await auth();
  const userId = session!.user.id;

  const workouts = await prisma.workout.findMany({
    where: { userId, archivedAt: null },
    orderBy: { updatedAt: "desc" },
    include: { exercises: { select: { targetSets: true, restSeconds: true } } },
  });

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">My Workouts</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/workouts/calendar">
              <CalendarDays /> Calendar
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/workouts/templates">Templates</Link>
          </Button>
          <Magnetic strength={10}>
            <Button asChild size="sm">
              <Link href="/workouts/new">
                <Plus /> New
              </Link>
            </Button>
          </Magnetic>
        </div>
      </div>

      {workouts.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No workouts yet"
          description="Create your first workout, or start from a template."
          action={
            <Magnetic>
              <Button asChild>
                <Link href="/workouts/new">Create a workout</Link>
              </Button>
            </Magnetic>
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {workouts.map((workout, i) => (
            <li
              key={workout.id}
              className="animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-backwards"
              style={{ animationDelay: `${Math.min(i, 10) * 40}ms`, animationDuration: "300ms" }}
            >
              <WorkoutListItem
                workout={{
                  id: workout.id,
                  name: workout.name,
                  dayLabel: workout.dayLabel,
                  exerciseCount: workout.exercises.length,
                  estimatedMinutes: estimateWorkoutMinutes(workout.exercises),
                  origin: workoutOrigin(workout.sourceTemplateId),
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
