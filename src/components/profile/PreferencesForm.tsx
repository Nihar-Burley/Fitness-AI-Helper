"use client";

import { useState } from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import type { WeightUnit } from "@prisma/client";

export function PreferencesForm({ initialUnit }: { initialUnit: WeightUnit }) {
  const { theme, setTheme, gymMode, setGymMode } = useTheme();
  const [unit, setUnit] = useState(initialUnit);
  const [saving, setSaving] = useState(false);

  const updateUnit = async (next: WeightUnit) => {
    setUnit(next);
    setSaving(true);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unitPreference: next }),
    });
    setSaving(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">Theme</p>
        <div className="flex gap-2">
          {(["system", "light", "dark"] as const).map((option) => (
            <button
              key={option}
              onClick={() => setTheme(option)}
              aria-pressed={theme === option}
              className={`rounded-lg border px-3 py-1.5 text-sm capitalize ${
                theme === option
                  ? "border-orange-600 bg-orange-600 text-white"
                  : "border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-200"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">Weight unit</p>
        <div className="flex gap-2">
          {(["KG", "LB"] as const).map((option) => (
            <button
              key={option}
              onClick={() => updateUnit(option)}
              aria-pressed={unit === option}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                unit === option
                  ? "border-orange-600 bg-orange-600 text-white"
                  : "border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-200"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
        {saving && <p className="mt-1 text-xs text-slate-400">Saving...</p>}
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={gymMode}
          onChange={(e) => setGymMode(e.target.checked)}
          className="size-4 rounded border-slate-300 text-orange-600"
        />
        Gym Mode (high-contrast, large controls)
      </label>
    </div>
  );
}
