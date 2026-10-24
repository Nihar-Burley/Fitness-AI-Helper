import Link from "next/link";
import type { LandingPlan } from "@/lib/home/landing";
import { SectionHeading } from "@/components/home/dashboard/SectionHeading";
import { SwipeRail } from "@/components/home/dashboard/SwipeRail";
import { PlanWeekBar } from "@/components/workout/PlanWeekBar";

export function PlanCards({ plans }: { plans: LandingPlan[] }) {
  return (
    <section aria-labelledby="plans-title">
      <SectionHeading id="plans-title" title="Ready-made plans" href="/workouts/templates" linkLabel={`See all ${plans.length}`} />
      <SwipeRail label="Ready-made plans" gridClassName="md:grid md:grid-cols-3 xl:grid-cols-5">
        {plans.map((plan) => (
          <li key={plan.id} className="shrink-0">
            <Link
              href="/workouts/templates"
              className="card-interactive flex h-full w-[220px] flex-col gap-1.5 rounded-[20px] border bg-card p-4 md:w-auto"
            >
              <span className="font-heading text-base font-semibold">{plan.name}</span>
              <span className="text-[13px] tabular-nums text-muted-foreground">
                {plan.daysPerWeek} {plan.daysPerWeek === 1 ? "day" : "days"} a week · about {plan.minutes} min
              </span>
              <PlanWeekBar days={plan.daysPerWeek} className="mt-1.5 gap-1" />
            </Link>
          </li>
        ))}
      </SwipeRail>
    </section>
  );
}
