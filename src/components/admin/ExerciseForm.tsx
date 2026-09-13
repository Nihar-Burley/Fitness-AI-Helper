"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import {
  ALL_MUSCLE_GROUPS,
  ALL_EQUIPMENT,
  ALL_MOVEMENT_PATTERNS,
  ALL_DIFFICULTIES,
  ALL_SPLITS,
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  MOVEMENT_PATTERN_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
} from "@/lib/exercises/taxonomy";
import type {
  Difficulty, Equipment, ExerciseStatus, MovementPattern, MuscleGroup, SplitCategory,
} from "@prisma/client";

export interface ExerciseFormValue {
  name: string;
  description: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  splitCategory: SplitCategory;
  movementPattern: MovementPattern;
  equipment: Equipment[];
  difficulty: Difficulty;
  quickCue: string;
  setupSteps: string[];
  executionSteps: string[];
  breathing: string;
  commonMistakes: string[];
  safetyNotes: string[];
  bestFor: string;
  whyUseIt: string[];
  programmingContext: string;
  status: ExerciseStatus;
}

export const BLANK_EXERCISE: ExerciseFormValue = {
  name: "",
  description: "",
  primaryMuscle: "CHEST",
  secondaryMuscles: [],
  splitCategory: "PUSH",
  movementPattern: "HORIZONTAL_PUSH",
  equipment: [],
  difficulty: "BEGINNER",
  quickCue: "",
  setupSteps: [],
  executionSteps: [],
  breathing: "",
  commonMistakes: [],
  safetyNotes: [],
  bestFor: "",
  whyUseIt: [],
  programmingContext: "",
  status: "DRAFT",
};

const linesToArray = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

function MultiSelect<T extends string>({
  label,
  options,
  labels,
  selected,
  onChange,
}: {
  label: string;
  options: T[];
  labels: Record<T, string>;
  selected: T[];
  onChange: (next: T[]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-slate-700 dark:text-slate-200">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              type="button"
              key={opt}
              onClick={() => onChange(active ? selected.filter((v) => v !== opt) : [...selected, opt])}
              className={`rounded-full border px-2.5 py-1 text-xs ${
                active ? "border-orange-600 bg-orange-600 text-white" : "border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              {labels[opt]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ExerciseForm({
  initial,
  exerciseId,
}: {
  initial: ExerciseFormValue;
  exerciseId?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof ExerciseFormValue>(key: K, v: ExerciseFormValue[K]) =>
    setValue((prev) => ({ ...prev, [key]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const url = exerciseId ? `/api/admin/exercises/${exerciseId}` : "/api/admin/exercises";
    const method = exerciseId ? "PATCH" : "POST";
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...value,
        bestFor: value.bestFor || null,
        programmingContext: value.programmingContext || null,
      }),
    });

    setSaving(false);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error ?? "Could not save exercise");
      return;
    }
    router.push("/admin/exercises");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Name</label>
        <input
          required
          value={value.name}
          onChange={(e) => set("name", e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Description</label>
        <textarea
          required
          rows={2}
          value={value.description}
          onChange={(e) => set("description", e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Primary muscle</span>
          <select
            value={value.primaryMuscle}
            onChange={(e) => set("primaryMuscle", e.target.value as MuscleGroup)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {ALL_MUSCLE_GROUPS.map((m) => (
              <option key={m} value={m}>
                {MUSCLE_LABELS[m]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Category</span>
          <select
            value={value.splitCategory}
            onChange={(e) => set("splitCategory", e.target.value as SplitCategory)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {ALL_SPLITS.map((s) => (
              <option key={s} value={s}>
                {SPLIT_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Movement pattern</span>
          <select
            value={value.movementPattern}
            onChange={(e) => set("movementPattern", e.target.value as MovementPattern)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {ALL_MOVEMENT_PATTERNS.map((p) => (
              <option key={p} value={p}>
                {MOVEMENT_PATTERN_LABELS[p]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Difficulty</span>
          <select
            value={value.difficulty}
            onChange={(e) => set("difficulty", e.target.value as Difficulty)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {ALL_DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_LABELS[d]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <MultiSelect
        label="Secondary muscles"
        options={ALL_MUSCLE_GROUPS}
        labels={MUSCLE_LABELS}
        selected={value.secondaryMuscles}
        onChange={(v) => set("secondaryMuscles", v)}
      />

      <MultiSelect
        label="Equipment"
        options={ALL_EQUIPMENT}
        labels={EQUIPMENT_LABELS}
        selected={value.equipment}
        onChange={(v) => set("equipment", v)}
      />

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Quick cue</label>
        <input
          required
          value={value.quickCue}
          onChange={(e) => set("quickCue", e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      {(
        [
          ["setupSteps", "Setup steps (one per line)"],
          ["executionSteps", "Execution steps (one per line)"],
          ["commonMistakes", "Common mistakes (one per line)"],
          ["safetyNotes", "Safety notes (one per line)"],
          ["whyUseIt", "Why use it (one per line)"],
        ] as const
      ).map(([key, label]) => (
        <div key={key}>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">{label}</label>
          <textarea
            rows={3}
            value={value[key].join("\n")}
            onChange={(e) => set(key, linesToArray(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
      ))}

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Breathing</label>
        <input
          required
          value={value.breathing}
          onChange={(e) => set("breathing", e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Best for</span>
          <input
            value={value.bestFor}
            onChange={(e) => set("bestFor", e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Programming context</span>
          <input
            value={value.programmingContext}
            onChange={(e) => set("programmingContext", e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </label>
      </div>

      <label className="text-sm">
        <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Status</span>
        <select
          value={value.status}
          onChange={(e) => set("status", e.target.value as ExerciseStatus)}
          className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </label>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <Button type="submit" disabled={saving} className="w-full sm:w-auto">
        {saving ? "Saving..." : "Save exercise"}
      </Button>
    </form>
  );
}
