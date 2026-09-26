import { format } from "date-fns";
import { History } from "lucide-react";
import type { TrackingType } from "@prisma/client";
import { formatSet, type SetMeasurement } from "@/lib/exercises/trackingType";

export interface PreviousPerformanceData {
  performedAt: string;
  sets: (SetMeasurement & { setNumber: number })[];
}

export function PreviousPerformanceCard({
  data,
  trackingType,
}: {
  data: PreviousPerformanceData | null;
  trackingType: TrackingType;
}) {
  if (!data || data.sets.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground">
        No previous performance yet - this is your first time logging this exercise.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <History className="size-3.5" aria-hidden />
        Last time - {format(new Date(data.performedAt), "d MMM yyyy")}
      </p>
      <ul className="mt-1.5 flex flex-col gap-0.5 text-sm font-medium text-foreground">
        {data.sets.map((set) => (
          <li key={set.setNumber}>{formatSet(set, trackingType)}</li>
        ))}
      </ul>
    </div>
  );
}
