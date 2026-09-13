import { ClipboardList, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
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
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Workouts</h1>
        <div className="flex gap-2">
          <LinkButton href="/workouts/templates" variant="outline" size="sm">
            Templates
          </LinkButton>
          <LinkButton href="/workouts/new" size="sm">
            <Plus className="size-4" aria-hidden />
            New
          </LinkButton>
        </div>
      </div>

      {workouts.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No workouts yet"
          description="Create your first workout, or start from a template."
          action={
            <LinkButton href="/workouts/new" variant="primary">
              Create a workout
            </LinkButton>
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {workouts.map((workout) => (
            <WorkoutListItem
              key={workout.id}
              workout={{
                id: workout.id,
                name: workout.name,
                dayLabel: workout.dayLabel,
                exerciseCount: workout.exercises.length,
                estimatedMinutes: estimateWorkoutMinutes(workout.exercises),
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
