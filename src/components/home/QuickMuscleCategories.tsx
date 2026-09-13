import Link from "next/link";
import { QUICK_MUSCLE_CATEGORIES } from "@/lib/exercises/taxonomy";

export function QuickMuscleCategories() {
  return (
    <div className="grid grid-cols-3 gap-2">
      {QUICK_MUSCLE_CATEGORIES.map((category) => {
        const sp = new URLSearchParams();
        category.muscles.forEach((m) => sp.append("muscle", m));
        return (
          <Link
            key={category.label}
            href={`/exercises?${sp.toString()}`}
            className="rounded-xl border border-slate-200 bg-white py-3 text-center text-sm font-medium text-slate-700 hover:border-orange-300 hover:text-orange-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-orange-800 dark:hover:text-orange-300"
          >
            {category.label}
          </Link>
        );
      })}
    </div>
  );
}
