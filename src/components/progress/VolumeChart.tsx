"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import type { WeeklyPoint } from "@/lib/progress/overview";

export function VolumeChart({ data }: { data: WeeklyPoint[] }) {
  const hasData = data.some((d) => d.volume > 0);

  if (!hasData) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
        Complete a workout to see your weekly training volume here.
      </div>
    );
  }

  return (
    <div className="h-48 rounded-xl border border-border bg-card p-3" role="img" aria-label="Weekly training volume in kilograms over the last 8 weeks">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="weekLabel" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={40} />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            formatter={(value) => [`${Number(value).toLocaleString()} kg`, "Volume"]}
            contentStyle={{
              fontSize: 12,
              borderRadius: 10,
              backgroundColor: "var(--popover)",
              color: "var(--popover-foreground)",
              border: "1px solid var(--border)",
            }}
          />
          <Bar dataKey="volume" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
