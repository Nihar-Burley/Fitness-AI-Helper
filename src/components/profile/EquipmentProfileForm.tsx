"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { ALL_EQUIPMENT, EQUIPMENT_LABELS } from "@/lib/exercises/taxonomy";
import type { Equipment } from "@prisma/client";
import { cn } from "@/lib/utils";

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
      <p className="mb-2 text-sm text-muted-foreground">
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
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-all active:scale-95",
                active
                  ? "border-success/40 bg-success/10 text-success"
                  : "border-input text-muted-foreground hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
              )}
            >
              {active && <Check className="size-3.5" aria-hidden />}
              {EQUIPMENT_LABELS[equipment]}
            </button>
          );
        })}
      </div>
      {saving && <p className="mt-2 text-xs text-muted-foreground">Saving...</p>}
    </div>
  );
}
