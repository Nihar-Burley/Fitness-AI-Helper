"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { ALL_EQUIPMENT, EQUIPMENT_LABELS } from "@/lib/exercises/taxonomy";
import type { Equipment } from "@prisma/client";

export function EquipmentProfileForm({ initial }: { initial: Equipment[] }) {
  const [selected, setSelected] = useState<Equipment[]>(initial);
  const [saving, setSaving] = useState(false);

  const toggle = async (equipment: Equipment) => {
    const next = selected.includes(equipment)
      ? selected.filter((e) => e !== equipment)
      : [...selected, equipment];
    setSelected(next);
    setSaving(true);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ availableEquipment: next }),
    });
    setSaving(false);
  };

  return (
    <div>
      <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">
        Exercise search and substitutions can prioritize equipment you actually have.
      </p>
      <div className="flex flex-wrap gap-2">
        {ALL_EQUIPMENT.map((equipment) => {
          const active = selected.includes(equipment);
          return (
            <button
              key={equipment}
              type="button"
              onClick={() => toggle(equipment)}
              aria-pressed={active}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                active
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-slate-300 text-slate-500 dark:border-slate-700 dark:text-slate-400"
              }`}
            >
              {active && <Check className="size-3.5" aria-hidden />}
              {EQUIPMENT_LABELS[equipment]}
            </button>
          );
        })}
      </div>
      {saving && <p className="mt-2 text-xs text-slate-400">Saving...</p>}
    </div>
  );
}
