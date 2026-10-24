import Link from "next/link";
import type { Metadata } from "next";
import { ClipboardList, Plus } from "lucide-react";
import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { WorkoutsHeader } from "@/components/workout/WorkoutsHeader";
import { WorkoutCard } from "@/components/workout/WorkoutCard";
import { getWorkoutCards } from "@/lib/workouts/list";

export const metadata: Metadata = {
  title: "Workouts",
  robots: { index: false, follow: false },
};

function subtitle(total: number, fromPlans: number) {
  const count = `${total} ${total === 1 ? "workout" : "workouts"}`;
  if (total === 0 || fromPlans === 0) return count;
  return (
    <>
      {count}
      <span className="hidden sm:inline">
        {" "}
        · {total - fromPlans} your own, {fromPlans} from plans
      </span>
    </>
  );
}

export default async function WorkoutsPage() {
  const session = await auth();
  const workouts = await getWorkoutCards(session!.user.id);
  const fromPlans = workouts.filter((w) => w.origin.kind === "template").length;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-[18px]">
      <WorkoutsHeader title="Workouts" subtitle={subtitle(workouts.length, fromPlans)} active="workouts" />

      {workouts.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No workouts yet"
          description="Build your own workout, or add a ready-made plan and change anything in it."
          action={
            <>
              <Button asChild>
                <Link href="/workouts/new">
                  <Plus /> Build a workout
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/workouts/templates">Add a ready-made plan</Link>
              </Button>
            </>
          }
        />
      ) : (
        <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4" aria-label="Your workouts">
          {workouts.map((workout) => (
            <li key={workout.id}>
              <WorkoutCard workout={workout} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
