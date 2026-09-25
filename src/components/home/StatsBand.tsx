"use client";

import { Reveal } from "@/components/ui/reveal";
import { useCountUp } from "@/lib/hooks/useCountUp";
import type { LandingStats } from "@/lib/exercises/queries";

function Stat({ value, suffix, label }: { value: number; suffix?: string; label: string }) {
  const { ref, display } = useCountUp<HTMLParagraphElement>(value);
  return (
    <div className="text-center">
      <p ref={ref} className="text-3xl font-bold tabular-nums text-foreground sm:text-4xl">
        {display}
        {suffix}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export function StatsBand({ stats }: { stats: LandingStats }) {
  return (
    <section className="mt-20">
      <Reveal>
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 px-6 py-10 shadow-xl shadow-primary/5">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            <Stat value={stats.exerciseCount} suffix="+" label="Exercises in the library" />
            <Stat value={stats.muscleGroupCount} label="Muscle groups tracked" />
            <Stat value={stats.equipmentTypeCount} label="Equipment types supported" />
            <Stat value={stats.splitCategoryCount} label="PPL categories" />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
