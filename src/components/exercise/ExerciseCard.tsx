import Link from "next/link";
import { Dumbbell } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
} from "@/lib/exercises/taxonomy";
import type { Difficulty, Equipment, MuscleGroup, SplitCategory } from "@prisma/client";

export interface ExerciseCardData {
  id: string;
  name: string;
  slug: string;
  primaryMuscle: MuscleGroup;
  equipment: Equipment[];
  difficulty: Difficulty;
  splitCategory: SplitCategory;
  quickCue: string;
}

const SPLIT_CHART_VAR: Record<SplitCategory, string> = {
  PUSH: "var(--chart-1)",
  PULL: "var(--chart-2)",
  LEGS: "var(--chart-3)",
  OTHER: "var(--chart-5)",
};

export function ExerciseCard({ exercise }: { exercise: ExerciseCardData }) {
  const accent = SPLIT_CHART_VAR[exercise.splitCategory];

  return (
    <Link
      href={`/exercises/${exercise.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 focus-visible:-translate-y-0.5 focus-visible:shadow-lg"
    >
      <div
        className="relative flex h-24 items-center justify-center overflow-hidden"
        style={{ background: `color-mix(in oklch, ${accent} 14%, var(--card))` }}
      >
        <div
          className="absolute -right-4 -top-4 size-20 rounded-full opacity-20 blur-xl transition-opacity duration-300 group-hover:opacity-35"
          style={{ background: accent }}
        />
        <Dumbbell
          aria-hidden
          className="relative size-8 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
          style={{ color: accent }}
        />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight text-foreground transition-colors group-hover:text-primary">
            {exercise.name}
          </h3>
          <Badge variant="outline" className="shrink-0 text-[10px]">
            {SPLIT_LABELS[exercise.splitCategory]}
          </Badge>
        </div>
        <p className="line-clamp-1 text-xs text-muted-foreground">{exercise.quickCue}</p>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          <Badge>{MUSCLE_LABELS[exercise.primaryMuscle]}</Badge>
          <Badge variant="secondary">{EQUIPMENT_LABELS[exercise.equipment[0] ?? "OTHER"]}</Badge>
          <Badge variant="secondary">{DIFFICULTY_LABELS[exercise.difficulty]}</Badge>
        </div>
      </div>
    </Link>
  );
}
