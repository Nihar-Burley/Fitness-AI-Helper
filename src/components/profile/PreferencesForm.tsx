"use client";

import { useState } from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import type { WeightUnit } from "@prisma/client";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-lg border px-3 py-1.5 text-sm capitalize transition-all active:scale-95",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20"
          : "border-input text-foreground/80 hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
      )}
    >
      {children}
    </button>
  );
}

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
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-1.5 text-sm font-medium text-foreground">Theme</p>
        <div className="flex gap-2">
          {(["system", "light", "dark"] as const).map((option) => (
            <Pill key={option} active={theme === option} onClick={() => setTheme(option)}>
              {option}
            </Pill>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-foreground">Weight unit</p>
        <div className="flex gap-2">
          {(["KG", "LB"] as const).map((option) => (
            <Pill key={option} active={unit === option} onClick={() => updateUnit(option)}>
              {option}
            </Pill>
          ))}
        </div>
        {saving && <p className="mt-1 text-xs text-muted-foreground">Saving...</p>}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3.5 py-3">
        <Label htmlFor="gym-mode-toggle" className="text-sm font-normal text-foreground">
          Gym Mode (high-contrast, large controls)
        </Label>
        <Switch id="gym-mode-toggle" checked={gymMode} onCheckedChange={setGymMode} />
      </div>
    </div>
  );
}
