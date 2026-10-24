import Link from "next/link";
import { format } from "date-fns";
import { TrendingUp } from "lucide-react";
import type { ExerciseNumbers } from "@/lib/progress/exerciseNumbers";

function Cell({ label, value, sub }: { label: string; value: string; sub: string | null }) {
  return (
    <div className="min-w-0 px-3.5 py-3">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="truncate font-heading text-lg font-semibold tabular-nums tracking-[-0.02em]">{value}</p>
      {sub && <p className="text-[11.5px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

/** "Your numbers" strip (from design A): Last time · Best · Est. max, from the user's own sets. */
export function ExerciseNumbersStrip({ numbers, progressHref }: { numbers: ExerciseNumbers | null; progressHref: string }) {
  if (!numbers) {
    return (
      <p className="rounded-[18px] border border-dashed px-3.5 py-3 text-sm text-muted-foreground">
        Log this exercise in a workout and your last time, best set and estimated max show up here.
      </p>
    );
  }
  const { lastTime, best, estimatedMax } = numbers;
  const lastSub = [lastTime.unit, format(lastTime.date, "d MMM")].filter(Boolean).join(" · ");

  return (
    <div className="flex flex-col gap-1.5">
      <div className={`grid divide-x overflow-hidden rounded-[18px] border bg-card ${estimatedMax ? "grid-cols-3" : "grid-cols-2"}`}>
        <Cell label="Last time" value={lastTime.value} sub={lastSub} />
        <Cell label="Best" value={best.value} sub={best.unit} />
        {estimatedMax && <Cell label="Est. max" value={String(estimatedMax)} sub="kg" />}
      </div>
      <Link href={progressHref} className="flex w-fit items-center gap-1.5 self-end rounded-md px-1.5 py-1 text-[13px] font-bold text-primary hover:bg-primary-soft">
        <TrendingUp className="size-3.5" aria-hidden />
        See my progress
      </Link>
    </div>
  );
}
