import { ExerciseForm, BLANK_EXERCISE } from "@/components/admin/ExerciseForm";

export default function NewExercisePage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">New Exercise</h1>
      <ExerciseForm initial={BLANK_EXERCISE} />
    </div>
  );
}
