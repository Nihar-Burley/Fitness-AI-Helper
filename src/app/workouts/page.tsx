import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { estimateWorkoutMinutes } from "@/lib/workouts/estimate";
import { WorkoutListItem } from "@/components/workout/WorkoutListItem";

export default async function WorkoutsPage() {
  const session = await auth();
  const userId = session!.user.id;

  const workouts = await prisma.workout.findMany({
    where: { userId, archivedAt: null },
    orderBy: { updatedAt: "desc" },
    include: { exercises: { select: { targetSets: true, restSeconds: true } } },
  });

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">My Workouts</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/workouts/templates">Templates</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/workouts/new">
              <Plus /> New
            </Link>
          </Button>
        </div>
      </div>

      {workouts.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No workouts yet"
          description="Create your first workout, or start from a template."
          action={
            <Button asChild>
              <Link href="/workouts/new">Create a workout</Link>
            </Button>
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
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
