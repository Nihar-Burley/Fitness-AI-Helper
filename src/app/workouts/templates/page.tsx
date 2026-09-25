import type { Metadata } from "next";
import { WORKOUT_TEMPLATES } from "@/lib/workouts/templates";
import { TemplateCard } from "@/components/workout/TemplateCard";

export const metadata: Metadata = {
  title: "Workout Templates",
  robots: { index: false, follow: false },
};

export default function WorkoutTemplatesPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Workout Templates</h1>
      <p className="mb-5 text-sm text-muted-foreground">
        Start from a proven structure, then add, remove, or reorder exercises freely.
      </p>
      <div className="flex flex-col gap-3">
        {WORKOUT_TEMPLATES.map((t, i) => (
          <div
            key={t.id}
            className="animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-backwards"
            style={{ animationDelay: `${i * 40}ms`, animationDuration: "300ms" }}
          >
            <TemplateCard template={t} />
          </div>
        ))}
      </div>
    </div>
  );
}
