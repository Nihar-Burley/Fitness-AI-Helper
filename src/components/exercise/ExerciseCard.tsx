import Link from "next/link";
import Image from "next/image";
import { Bricolage_Grotesque } from "next/font/google";
import { Dumbbell } from "lucide-react";
import {
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
  CATEGORY_SHORT_LABELS,
} from "@/lib/exercises/taxonomy";
import type { Difficulty, Equipment, ExerciseCategory, MuscleGroup, SplitCategory } from "@prisma/client";
import { cn } from "@/lib/utils";

// Self-hosted via next/font (no runtime request, no layout shift). Called once at module
// scope, so it's a single font instance even though ExerciseCard renders many times per grid.
const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600", "700", "800"] });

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

const SPLIT_CHART_VAR: Record<SplitCategory, string> = {
  PUSH: "var(--chart-1)",
  PULL: "var(--chart-2)",
  LEGS: "var(--chart-3)",
  OTHER: "var(--chart-5)",
};

const DIFFICULTY_DOT_CLASS: Record<Difficulty, string> = {
  BEGINNER: "bg-success",
  INTERMEDIATE: "bg-warning",
  ADVANCED: "bg-destructive",
};

/** Strength exercises are labelled by their Push/Pull/Legs split; mobility and cardio by their
 * section, since their split is always "Other" and says nothing useful. */
function sectionTag(exercise: Pick<ExerciseCardData, "splitCategory" | "category">): { label: string; accent: string } {
  if (exercise.category && exercise.category !== "STRENGTH") {
    return {
      label: CATEGORY_SHORT_LABELS[exercise.category],
      accent: exercise.category === "MOBILITY" ? "var(--chart-4)" : "var(--chart-5)",
    };
  }
  return { label: SPLIT_LABELS[exercise.splitCategory], accent: SPLIT_CHART_VAR[exercise.splitCategory] };
}

/** Colored dot + small-caps label, using the --chart-N accent. Used in list view, where there's
 * no room for the filled badge the grid card uses over its thumbnail. */
function CategoryTag({ exercise }: { exercise: Pick<ExerciseCardData, "splitCategory" | "category"> }) {
  const { label, accent } = sectionTag(exercise);
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: accent }}>
      <span className="size-1.5 shrink-0 rounded-full" style={{ background: accent }} aria-hidden />
      {label}
    </span>
  );
}

/** Filled version of the same tag, for the badge row under the grid card's thumbnail. */
function CategoryBadge({ exercise }: { exercise: Pick<ExerciseCardData, "splitCategory" | "category"> }) {
  const { label, accent } = sectionTag(exercise);
  return (
    <span
      className="inline-flex items-center rounded-md px-2 py-1 text-[11px] font-semibold"
      style={{ color: accent, background: `color-mix(in oklch, ${accent} 16%, transparent)` }}
    >
      {label}
    </span>
  );
}

/** Small "traffic-light" dot + label, matching the difficulty coloring used elsewhere
 * (DIFFICULTY_BADGE_VARIANT) without the weight of a full pill badge. */
function DifficultyTag({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <span className={cn("size-1.5 shrink-0 rounded-full", DIFFICULTY_DOT_CLASS[difficulty])} aria-hidden />
      {DIFFICULTY_LABELS[difficulty]}
    </span>
  );
}

/** A hairline divider standing in for a punctuation separator between two short facts
 * (e.g. "Chest" / "Barbell") - reads cleaner than a middle dot or pipe character at 11px. */
function Divider() {
  return <span className="h-3 w-px shrink-0 bg-border" aria-hidden />;
}

export function ExerciseCard({
  exercise,
  view = "grid",
}: {
  exercise: ExerciseCardData;
  view?: "grid" | "list";
}) {
  const { accent } = sectionTag(exercise);
  const imageUrl = exercise.media?.[0]?.url;

  if (view === "list") {
    return (
      <Link
        href={`/exercises/${exercise.slug}`}
        className="card-interactive group flex items-center gap-4 rounded-xl bg-card px-4 py-3.5 transition-colors hover:bg-accent"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <CategoryTag exercise={exercise} />
          <h3 className={cn(display.className, "truncate text-foreground transition-colors group-hover:text-primary")}>
            {exercise.name}
          </h3>
          <p className="line-clamp-1 text-xs text-muted-foreground">{exercise.quickCue}</p>
        </div>
        <div className="hidden shrink-0 items-center gap-3 sm:flex">
          <span className="text-xs text-muted-foreground">{MUSCLE_LABELS[exercise.primaryMuscle]}</span>
          <Divider />
          <span className="text-xs text-muted-foreground">{EQUIPMENT_LABELS[exercise.equipment[0] ?? "OTHER"]}</span>
          <Divider />
          <DifficultyTag difficulty={exercise.difficulty} />
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/exercises/${exercise.slug}`}
      className="card-interactive group flex h-full flex-col overflow-hidden rounded-xl bg-card"
    >
      <div
        className="relative flex h-36 items-center justify-center overflow-hidden"
        style={{
          background: `radial-gradient(120% 140% at 30% 0%, color-mix(in oklch, ${accent} 30%, transparent) 0%, transparent 68%), var(--card)`,
        }}
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={`${exercise.name} — exercise demonstration`}
            fill
            sizes="(min-width: 1536px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            // RepDB stills are square; `contain` keeps the full figure (head to feet) inside the
            // landscape card instead of `cover` cropping it - the split-accent gradient behind
            // shows through the pillarboxed sides instead of a plain letterbox bar.
            className="object-contain transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <Dumbbell
            aria-hidden
            className="relative size-14 opacity-80 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
            style={{ color: accent }}
          />
        )}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 62%)" }}
        />
        <div className="absolute inset-x-3 bottom-2.5">
          <h3 className={cn(display.className, "text-lg leading-tight text-white drop-shadow-sm")}>{exercise.name}</h3>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <CategoryBadge exercise={exercise} />
          <span className="rounded-md bg-secondary px-2 py-1 text-[11px] font-medium text-secondary-foreground">
            {EQUIPMENT_LABELS[exercise.equipment[0] ?? "OTHER"]}
          </span>
        </div>
        <p className="line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">{exercise.quickCue}</p>
        <DifficultyTag difficulty={exercise.difficulty} />
      </div>
    </Link>
  );
}