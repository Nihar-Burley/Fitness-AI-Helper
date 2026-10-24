import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkoutsTabs } from "./WorkoutsTabs";
import { NewWorkoutButton } from "./NewWorkoutButton";

/**
 * Header shared by Your workouts and Plans (redesign round 4, design A). Phone: title, Calendar and
 * "+" on one row, the section switch below. Desktop: title left; switch, Calendar and New workout
 * right. Guests (Plans only) get the title alone.
 */
export function WorkoutsHeader({
  title,
  subtitle,
  active,
}: {
  title: string;
  subtitle: React.ReactNode;
  /** Null for guests: no switch, Calendar or New workout. */
  active: "workouts" | "plans" | null;
}) {
  return (
    <header className="flex flex-wrap items-center gap-x-2 gap-y-3.5 sm:flex-nowrap sm:items-end sm:gap-2.5">
      <div className="min-w-0 flex-1">
        <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight sm:text-[32px]">{title}</h1>
        <p className="text-[13.5px] tabular-nums text-muted-foreground sm:text-sm">{subtitle}</p>
      </div>
      {active && (
        <>
          <WorkoutsTabs active={active} className="order-last w-full sm:order-none sm:w-[280px]" />
          <Button asChild variant="outline" size="icon" className="rounded-lg sm:hidden">
            <Link href="/workouts/calendar" aria-label="Calendar">
              <CalendarDays />
            </Link>
          </Button>
          <Button asChild variant="outline" className="hidden sm:inline-flex">
            <Link href="/workouts/calendar">
              <CalendarDays /> Calendar
            </Link>
          </Button>
          <NewWorkoutButton />
        </>
      )}
    </header>
  );
}
