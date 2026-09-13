"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface Prescription {
  targetSets: number;
  targetRepMin: number;
  targetRepMax: number;
  targetWeight: number | null;
  restSeconds: number;
  notes: string | null;
}

export function EditPrescriptionSheet({
  exerciseName,
  initial,
  onClose,
  onSave,
}: {
  exerciseName: string;
  initial: Prescription;
  onClose: () => void;
  onSave: (value: Prescription) => Promise<void>;
}) {
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(value);
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Edit ${exerciseName}`}>
      <button aria-label="Close" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white p-4 pb-[calc(env(safe-area-inset-bottom)+16px)] dark:bg-slate-900 sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-sm sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">{exerciseName}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Sets</span>
            <input
              type="number"
              min={1}
              max={20}
              value={value.targetSets}
              onChange={(e) => setValue({ ...value, targetSets: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Rest (sec)</span>
            <input
              type="number"
              min={0}
              max={900}
              step={15}
              value={value.restSeconds}
              onChange={(e) => setValue({ ...value, restSeconds: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Rep min</span>
            <input
              type="number"
              min={1}
              max={100}
              value={value.targetRepMin}
              onChange={(e) => setValue({ ...value, targetRepMin: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Rep max</span>
            <input
              type="number"
              min={1}
              max={100}
              value={value.targetRepMax}
              onChange={(e) => setValue({ ...value, targetRepMax: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          <label className="col-span-2 text-sm">
            <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Target weight (kg, optional)</span>
            <input
              type="number"
              min={0}
              max={2000}
              step={0.5}
              value={value.targetWeight ?? ""}
              onChange={(e) => setValue({ ...value, targetWeight: e.target.value ? Number(e.target.value) : null })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
          <label className="col-span-2 text-sm">
            <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">Notes (optional)</span>
            <textarea
              rows={2}
              value={value.notes ?? ""}
              onChange={(e) => setValue({ ...value, notes: e.target.value || null })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </label>
        </div>

        <Button className="mt-4 w-full" onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </div>
  );
}
