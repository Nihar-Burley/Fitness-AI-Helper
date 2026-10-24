import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { WorkoutsHeader } from "@/components/workout/WorkoutsHeader";
import { PlanList } from "@/components/workout/PlanList";
import { getPlanSummaries } from "@/lib/workouts/plans";

export const metadata: Metadata = {
  title: "Plans",
  robots: { index: false, follow: false },
};

export default async function WorkoutPlansPage() {
  const session = await auth();
  const plans = getPlanSummaries();
  const signedIn = Boolean(session?.user);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-[18px]">
      <WorkoutsHeader
        title={signedIn ? "Workouts" : "Plans"}
        subtitle={
          <>
            {plans.length} ready-made plans<span className="hidden sm:inline">. Add one, then change anything in it.</span>
          </>
        }
        active={signedIn ? "plans" : null}
      />
      <p className="-mt-0.5 text-[13px] text-muted-foreground sm:hidden">Add a plan, then change anything in it.</p>
      <PlanList plans={plans} />
    </div>
  );
}
