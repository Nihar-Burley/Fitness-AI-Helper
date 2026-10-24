import { cn } from "@/lib/utils";

/** Longest plan is six days, so six segments read as "days a week out of the most we offer". */
const WEEK_SEGMENTS = 6;

/** Days-a-week bar for a ready-made plan (landing page and Plans page). */
export function PlanWeekBar({ days, className }: { days: number; className?: string }) {
  return (
    <span aria-hidden className={cn("flex gap-[3px]", className)}>
      {Array.from({ length: WEEK_SEGMENTS }, (_, i) => (
        <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < days ? "bg-primary" : "bg-chart-muted")} />
      ))}
    </span>
  );
}
