"use client";

import { format } from "date-fns";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import type { ExerciseProgressPoint } from "@/lib/progress/exerciseProgress";

export function StrengthChart({
  data,
  metricLabel = "Est. 1RM",
  unit = "kg",
}: {
  data: ExerciseProgressPoint[];
  /** What the line measures, e.g. "Est. 1RM", "Best reps", "Longest hold". */
  metricLabel?: string;
  unit?: string;
}) {
  if (data.length < 2) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
        Log this exercise a couple more times to see your trend.
      </div>
    );
  }

  const chartData = data.map((d) => ({ ...d, label: format(new Date(d.date), "d MMM") }));

  return (
    <div className="h-48 rounded-xl border border-border bg-card p-3" role="img" aria-label={`${metricLabel} over time`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={40} />
          <Tooltip
            formatter={(value) => [`${Number(value)} ${unit}`, metricLabel]}
            contentStyle={{
              fontSize: 12,
              borderRadius: 10,
              backgroundColor: "var(--popover)",
              color: "var(--popover-foreground)",
              border: "1px solid var(--border)",
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="var(--chart-1)"
            strokeWidth={2.5}
            dot={{ r: 3, fill: "var(--chart-1)" }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
