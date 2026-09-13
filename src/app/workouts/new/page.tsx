"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export default function NewWorkoutPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dayLabel, setDayLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const response = await fetch("/api/workouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description: description || undefined,
        dayLabel: dayLabel || undefined,
      }),
    });

    setLoading(false);
    if (!response.ok) {
      setError("Could not create workout. Please try again.");
      return;
    }
    const { workout } = await response.json();
    router.push(`/workouts/${workout.id}`);
  };

  return (
    <div className="mx-auto max-w-md py-4">
      <h1 className="mb-4 text-2xl font-bold text-slate-900 dark:text-white">New Workout</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Workout name
          </label>
          <input
            id="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Push Day"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label htmlFor="dayLabel" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Day label (optional)
          </label>
          <input
            id="dayLabel"
            value={dayLabel}
            onChange={(e) => setDayLabel(e.target.value)}
            placeholder="e.g. Day 1"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label htmlFor="description" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Description (optional)
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <Button type="submit" disabled={loading || !name.trim()}>
          {loading ? "Creating..." : "Create workout"}
        </Button>
      </form>
    </div>
  );
}
