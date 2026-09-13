import Link from "next/link";
import { Dumbbell } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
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

export function ExerciseCard({ exercise }: { exercise: ExerciseCardData }) {
  return (
    <Link
      href={`/exercises/${exercise.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900 gym:border-neutral-800 gym:bg-neutral-950"
    >
      <div className="flex h-24 items-center justify-center bg-gradient-to-br from-orange-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 gym:from-neutral-900 gym:to-black">
        <Dumbbell aria-hidden className="size-8 text-orange-400/70 dark:text-orange-500/50" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight text-slate-900 group-hover:text-orange-700 dark:text-white dark:group-hover:text-orange-300 gym:text-white">
            {exercise.name}
          </h3>
          <Badge className="shrink-0">{SPLIT_LABELS[exercise.splitCategory]}</Badge>
        </div>
        <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400 gym:text-neutral-400">
          {exercise.quickCue}
        </p>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          <Badge>{MUSCLE_LABELS[exercise.primaryMuscle]}</Badge>
          <Badge>{EQUIPMENT_LABELS[exercise.equipment[0] ?? "OTHER"]}</Badge>
          <Badge>{DIFFICULTY_LABELS[exercise.difficulty]}</Badge>
        </div>
      </div>
    </Link>
  );
}
