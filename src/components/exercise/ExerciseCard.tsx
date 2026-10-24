import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Dumbbell } from "lucide-react";
import { EQUIPMENT_LABELS, DIFFICULTY_LABELS } from "@/lib/exercises/taxonomy";
import type { Difficulty, Equipment, ExerciseCategory, MuscleGroup, SplitCategory } from "@prisma/client";

export interface ExerciseCardData {
  id: string;
  name: string;
  slug: string;
  primaryMuscle: MuscleGroup;
  equipment: Equipment[];
  difficulty: Difficulty;
  splitCategory: SplitCategory;
  /** Catalog section; Strength when omitted. */
  category?: ExerciseCategory;
  quickCue: string;
  media?: { url: string }[];
}

/** "Barbell · Intermediate": the two facts people scan for, in plain words. */
function metaLine(exercise: ExerciseCardData) {
  return `${EQUIPMENT_LABELS[exercise.equipment[0] ?? "OTHER"]} · ${DIFFICULTY_LABELS[exercise.difficulty]}`;
}

function Picture({ exercise, sizes, className }: { exercise: ExerciseCardData; sizes: string; className: string }) {
  const imageUrl = exercise.media?.[0]?.url;
  return (
    <span className={`relative flex items-center justify-center overflow-hidden bg-media text-media-foreground ${className}`}>
      {imageUrl ? (
        <Image src={imageUrl} alt="" fill sizes={sizes} className="object-contain" />
      ) : (
        <Dumbbell aria-hidden className="size-1/3 max-h-12 max-w-12 opacity-55" />
      )}
    </span>
  );
}

/**
 * Catalog card (redesign round 2): picture on top, then name, "equipment · level" and the form
 * tip on one line. The list variant is a compact row for scanning long results.
 */
export function ExerciseCard({ exercise, view = "grid" }: { exercise: ExerciseCardData; view?: "grid" | "list" }) {
  if (view === "list") {
    return (
      <Link
        href={`/exercises/${exercise.slug}`}
        className="card-interactive group flex items-center gap-3.5 rounded-[20px] border bg-card p-2.5 pr-4"
      >
        <Picture exercise={exercise} sizes="64px" className="size-16 shrink-0 rounded-[14px]" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="truncate text-[15px] font-bold text-foreground group-hover:underline group-hover:underline-offset-4">
            {exercise.name}
          </h3>
          <span className="truncate text-[13px] text-muted-foreground">{metaLine(exercise)}</span>
          <span className="hidden truncate text-[13px] text-muted-foreground sm:block">{exercise.quickCue}</span>
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    );
  }

  return (
    <Link
      href={`/exercises/${exercise.slug}`}
      className="card-interactive group flex h-full flex-col overflow-hidden rounded-[20px] border bg-card"
    >
      <Picture
        exercise={exercise}
        sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
        className="aspect-[4/3] w-full"
      />
      <span className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
        <h3 className="line-clamp-2 text-[14.5px] font-bold leading-snug text-foreground group-hover:underline group-hover:underline-offset-4">
          {exercise.name}
        </h3>
        <span className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">{metaLine(exercise)}</span>
        <span className="mt-1.5 truncate text-[12.5px] text-muted-foreground">{exercise.quickCue}</span>
      </span>
    </Link>
  );
}
