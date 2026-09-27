"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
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
    <div className="rounded-xl border border-border bg-card p-3">
      <div
        className="h-48"
        role="img"
        aria-label="Weekly training volume in kilograms over the last 8 weeks, with this week highlighted"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis dataKey="weekLabel" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={40} />
            <Tooltip
              cursor={{ fill: "var(--muted)" }}
              formatter={(value) => [`${Number(value).toLocaleString()} kg`, "Volume"]}
              contentStyle={{
                fontSize: 13,
                fontWeight: 600,
                borderRadius: 10,
                backgroundColor: "var(--inverse)",
                color: "var(--inverse-foreground)",
                border: "none",
              }}
              labelStyle={{ color: "var(--inverse-foreground)" }}
              itemStyle={{ color: "var(--inverse-foreground)" }}
            />
            <Bar dataKey="volume" radius={[6, 6, 0, 0]}>
              {data.map((entry, i) => (
                <Cell key={entry.weekLabel} fill={i === data.length - 1 ? "var(--chart-1)" : "var(--chart-muted)"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 flex items-center justify-end gap-1.5 text-sm text-muted-foreground">
        <span className="size-2 rounded-full" style={{ background: "var(--primary)" }} aria-hidden />
        This week
      </p>
    </div>
  );
}
