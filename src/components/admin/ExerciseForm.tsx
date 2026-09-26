"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  ALL_MUSCLE_GROUPS,
  ALL_EQUIPMENT,
  ALL_MOVEMENT_PATTERNS,
  ALL_DIFFICULTIES,
  ALL_SPLITS,
  ALL_CATEGORIES,
  CATEGORY_LABELS,
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  MOVEMENT_PATTERN_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
} from "@/lib/exercises/taxonomy";
import { ALL_TRACKING_TYPES, TRACKING_TYPE_DESCRIPTIONS, TRACKING_TYPE_LABELS } from "@/lib/exercises/trackingType";
import type {
  Difficulty, Equipment, ExerciseCategory, ExerciseStatus, MovementPattern, MuscleGroup, SplitCategory, TrackingType,
} from "@prisma/client";

export interface ExerciseFormValue {
  name: string;
  description: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  splitCategory: SplitCategory;
  category: ExerciseCategory;
  movementPattern: MovementPattern;
  equipment: Equipment[];
  trackingType: TrackingType;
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
  muscleIllustrationUrl: string;
}

export const BLANK_EXERCISE: ExerciseFormValue = {
  name: "",
  description: "",
  primaryMuscle: "CHEST",
  secondaryMuscles: [],
  splitCategory: "PUSH",
  category: "STRENGTH",
  movementPattern: "HORIZONTAL_PUSH",
  equipment: [],
  trackingType: "WEIGHT_REPS",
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
  muscleIllustrationUrl: "",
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
      <legend className="mb-1.5 text-sm font-medium text-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              type="button"
              key={opt}
              onClick={() => onChange(active ? selected.filter((v) => v !== opt) : [...selected, opt])}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs transition-all active:scale-95",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input text-muted-foreground hover:border-primary/40 hover:bg-accent"
              )}
            >
              {labels[opt]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  labels,
  onChange,
}: {
  label: string;
  value: T;
  options: T[];
  labels: Record<T, string>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt} value={opt}>
              {labels[opt]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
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

  const set = <K extends keyof ExerciseFormValue>(key: K, v: ExerciseFormValue[K]) =>
    setValue((prev) => ({ ...prev, [key]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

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
      toast.error(data.error ?? "Could not save exercise");
      return;
    }
    toast.success(exerciseId ? "Exercise updated" : "Exercise created");
    router.push("/admin/exercises");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="grid gap-1.5">
        <Label htmlFor="ex-name">Name</Label>
        <Input id="ex-name" required value={value.name} onChange={(e) => set("name", e.target.value)} />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="ex-description">Description</Label>
        <Textarea
          id="ex-description"
          required
          rows={2}
          value={value.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <SelectField
          label="Primary muscle"
          value={value.primaryMuscle}
          options={ALL_MUSCLE_GROUPS}
          labels={MUSCLE_LABELS}
          onChange={(v) => set("primaryMuscle", v)}
        />
        <SelectField
          label="Category"
          value={value.splitCategory}
          options={ALL_SPLITS}
          labels={SPLIT_LABELS}
          onChange={(v) => set("splitCategory", v)}
        />
        <SelectField
          label="Movement pattern"
          value={value.movementPattern}
          options={ALL_MOVEMENT_PATTERNS}
          labels={MOVEMENT_PATTERN_LABELS}
          onChange={(v) => set("movementPattern", v)}
        />
        <SelectField
          label="Difficulty"
          value={value.difficulty}
          options={ALL_DIFFICULTIES}
          labels={DIFFICULTY_LABELS}
          onChange={(v) => set("difficulty", v)}
        />
      </div>

      <SelectField
        label="Section"
        value={value.category}
        options={ALL_CATEGORIES}
        labels={CATEGORY_LABELS}
        onChange={(v) => set("category", v)}
      />

      <div className="grid gap-1.5">
        <SelectField
          label="Tracked by"
          value={value.trackingType}
          options={ALL_TRACKING_TYPES}
          labels={TRACKING_TYPE_LABELS}
          onChange={(v) => set("trackingType", v)}
        />
        <p className="text-xs text-muted-foreground">
          {TRACKING_TYPE_DESCRIPTIONS[value.trackingType]} Changing this doesn&apos;t convert sets people have
          already logged.
        </p>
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

      <div className="grid gap-1.5">
        <Label htmlFor="ex-quickcue">Quick cue</Label>
        <Input id="ex-quickcue" required value={value.quickCue} onChange={(e) => set("quickCue", e.target.value)} />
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
        <div key={key} className="grid gap-1.5">
          <Label htmlFor={`ex-${key}`}>{label}</Label>
          <Textarea
            id={`ex-${key}`}
            rows={3}
            value={value[key].join("\n")}
            onChange={(e) => set(key, linesToArray(e.target.value))}
          />
        </div>
      ))}

      <div className="grid gap-1.5">
        <Label htmlFor="ex-breathing">Breathing</Label>
        <Input id="ex-breathing" required value={value.breathing} onChange={(e) => set("breathing", e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="ex-bestfor">Best for</Label>
          <Input id="ex-bestfor" value={value.bestFor} onChange={(e) => set("bestFor", e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ex-context">Programming context</Label>
          <Input id="ex-context" value={value.programmingContext} onChange={(e) => set("programmingContext", e.target.value)} />
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="ex-illustration">Muscle illustration image URL</Label>
        <Input
          id="ex-illustration"
          type="url"
          placeholder="https://your-cdn.example.com/exercises/incline-bench-press.jpg"
          value={value.muscleIllustrationUrl}
          onChange={(e) => set("muscleIllustrationUrl", e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Optional. A licensed illustration showing the exercise with muscles highlighted, hosted
          externally (e.g. your media CDN). Leave blank to fall back to the built-in muscle
          diagram. Clear the field and save to remove an existing illustration.
        </p>
        {value.muscleIllustrationUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- admin-only preview of an arbitrary external URL
          <img
            src={value.muscleIllustrationUrl}
            alt="Muscle illustration preview"
            className="mt-1 h-40 w-full max-w-xs rounded-lg border border-border object-cover"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        )}
      </div>

      <div className="max-w-xs">
        <SelectField
          label="Status"
          value={value.status}
          options={["DRAFT", "PUBLISHED", "ARCHIVED"] as ExerciseStatus[]}
          labels={{ DRAFT: "Draft", PUBLISHED: "Published", ARCHIVED: "Archived" }}
          onChange={(v) => set("status", v)}
        />
      </div>

      <Button type="submit" disabled={saving} className="w-full sm:w-auto">
        {saving && <Loader2 className="animate-spin" />}
        {saving ? "Saving..." : "Save exercise"}
      </Button>
    </form>
  );
}
