import type { Metadata } from "next";
import { NewWorkoutForm } from "@/components/workout/NewWorkoutForm";

export const metadata: Metadata = {
  title: "New workout",
  robots: { index: false, follow: false },
};

/** Direct link to the same form the Workouts page opens in a sheet or dialog. */
export default function NewWorkoutPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">New workout</h1>
      <div className="rounded-[22px] border bg-card p-5 shadow-card">
        <NewWorkoutForm />
      </div>
    </div>
  );
}
