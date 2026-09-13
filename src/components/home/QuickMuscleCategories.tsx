import Link from "next/link";
import { Dumbbell } from "lucide-react";
import { QUICK_MUSCLE_CATEGORIES } from "@/lib/exercises/taxonomy";

const ACCENTS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-1)"];

export function QuickMuscleCategories() {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {QUICK_MUSCLE_CATEGORIES.map((category, i) => {
        const sp = new URLSearchParams();
        category.muscles.forEach((m) => sp.append("muscle", m));
        const accent = ACCENTS[i % ACCENTS.length];
        return (
          <Link
            key={category.label}
            href={`/exercises?${sp.toString()}`}
            className="group flex flex-col items-center gap-2 rounded-xl border border-border bg-card py-4 text-center text-sm font-medium text-foreground transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
          >
            <span
              className="flex size-9 items-center justify-center rounded-full transition-transform group-hover:scale-110"
              style={{ background: `color-mix(in oklch, ${accent} 18%, transparent)`, color: accent }}
            >
              <Dumbbell className="size-4.5" aria-hidden />
            </span>
            {category.label}
          </Link>
        );
      })}
    </div>
  );
}
