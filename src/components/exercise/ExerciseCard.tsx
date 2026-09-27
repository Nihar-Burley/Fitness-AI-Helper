import Link from "next/link";
import Image from "next/image";
import { Dumbbell } from "lucide-react";
import {
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
  CATEGORY_SHORT_LABELS,
} from "@/lib/exercises/taxonomy";
import type { Difficulty, Equipment, ExerciseCategory, MuscleGroup, SplitCategory } from "@prisma/client";
import { Badge } from "@/components/ui/badge";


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

/** Strength exercises are labelled by their Push/Pull/Legs split; mobility and cardio by their
 * section, since their split is always "Other" and says nothing useful. */
function sectionLabel(exercise: Pick<ExerciseCardData, "splitCategory" | "category">): string | null {
  if (exercise.category && exercise.category !== "STRENGTH") return CATEGORY_SHORT_LABELS[exercise.category];
  // "Other" says nothing useful and would duplicate the equipment chip.
  return exercise.splitCategory === "OTHER" ? null : SPLIT_LABELS[exercise.splitCategory];
}

export function ExerciseCard({
  exercise,
  view = "grid",
}: {
  exercise: ExerciseCardData;
  view?: "grid" | "list";
}) {
  const imageUrl = exercise.media?.[0]?.url;
  const equipment = EQUIPMENT_LABELS[exercise.equipment[0] ?? "OTHER"];
  const section = sectionLabel(exercise);
  const meta = `${MUSCLE_LABELS[exercise.primaryMuscle]} · ${equipment} · ${DIFFICULTY_LABELS[exercise.difficulty]}`;

  if (view === "list") {
    return (
      <Link
        href={`/exercises/${exercise.slug}`}
        className="card-interactive group flex items-center gap-3.5 rounded-xl border bg-card px-4 py-3.5 shadow-card"
      >
        <span className="relative flex size-13 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-soft text-primary">
          {imageUrl ? (
            <Image src={imageUrl} alt="" fill sizes="52px" className="object-contain" />
          ) : (
            <Dumbbell aria-hidden className="size-6" />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="font-heading truncate font-semibold text-foreground group-hover:underline group-hover:underline-offset-4">
            {exercise.name}
          </h3>
          <span className="truncate text-sm text-muted-foreground">{meta}</span>
        </span>
        {section && <Badge variant="secondary" className="hidden sm:inline-flex">{section}</Badge>}
      </Link>
    );
  }

  return (
    <Link
      href={`/exercises/${exercise.slug}`}
      className="card-interactive group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-card"
    >
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-primary-soft text-primary">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={`${exercise.name} demonstration`}
            fill
            sizes="(min-width: 1536px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            // RepDB stills are square, so a square frame shows the whole figure with no side bands.
            className="object-contain"
          />
        ) : (
          <Dumbbell aria-hidden className="size-12 opacity-80" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <h3 className="font-heading font-semibold leading-snug text-foreground group-hover:underline group-hover:underline-offset-4">
          {exercise.name}
        </h3>
        <p className="line-clamp-2 flex-1 text-sm text-muted-foreground">{exercise.quickCue}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {section && <Badge>{section}</Badge>}
          <Badge variant="secondary">{equipment}</Badge>
          <Badge variant="secondary">{DIFFICULTY_LABELS[exercise.difficulty]}</Badge>
        </div>
      </div>
    </Link>
  );
}
