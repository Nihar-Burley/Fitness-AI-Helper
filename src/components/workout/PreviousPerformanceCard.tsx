import { format } from "date-fns";

export interface PreviousPerformanceData {
  performedAt: string;
  sets: { setNumber: number; weight: number; reps: number }[];
}

export function PreviousPerformanceCard({ data }: { data: PreviousPerformanceData | null }) {
  if (!data || data.sets.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-3 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400 gym:border-neutral-700 gym:text-neutral-400">
        No previous performance yet - this is your first time logging this exercise.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800 gym:border-neutral-800">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 gym:text-neutral-400">
        Last time - {format(new Date(data.performedAt), "d MMM yyyy")}
      </p>
      <ul className="mt-1 flex flex-col gap-0.5 text-sm text-slate-900 dark:text-white gym:text-white">
        {data.sets.map((set) => (
          <li key={set.setNumber}>
            {set.weight} kg × {set.reps}
          </li>
        ))}
      </ul>
    </div>
  );
}
