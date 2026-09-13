import { WORKOUT_TEMPLATES } from "@/lib/workouts/templates";
import { TemplateCard } from "@/components/workout/TemplateCard";

export default function WorkoutTemplatesPage() {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-slate-900 dark:text-white">Workout Templates</h1>
      <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
        Start from a proven structure, then add, remove, or reorder exercises freely.
      </p>
      <ul className="flex flex-col gap-3">
        {WORKOUT_TEMPLATES.map((t) => (
          <TemplateCard key={t.id} template={t} />
        ))}
      </ul>
    </div>
  );
}
