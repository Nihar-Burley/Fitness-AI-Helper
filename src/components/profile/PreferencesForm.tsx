"use client";

import { useState } from "react";
import { useTheme, type AccentColor } from "@/components/providers/ThemeProvider";
import type { WeightUnit } from "@prisma/client";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { SegmentedControl } from "@/components/ui/segmented-control";

// Swatches preview the light-mode step of each app colour (see globals.css).
const ACCENT_OPTIONS: { value: AccentColor; label: string; swatch: string }[] = [
  { value: "teal", label: "Teal", swatch: "#0b7a6c" },
  { value: "blue", label: "Blue", swatch: "#2463eb" },
  { value: "orange", label: "Orange", swatch: "#c2410c" },
];

export function PreferencesForm({ initialUnit }: { initialUnit: WeightUnit }) {
  const { theme, setTheme, accent, setAccent, gymMode, setGymMode } = useTheme();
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
      <div className="flex flex-col gap-2">
        <p className="text-[15px] font-bold text-foreground">App colour</p>
        <SegmentedControl label="App colour" value={accent} onChange={setAccent} options={ACCENT_OPTIONS} />
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-[15px] font-bold text-foreground">Theme</p>
        <SegmentedControl
          label="Theme"
          value={theme}
          onChange={setTheme}
          options={[
            { value: "system", label: "Automatic" },
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-[15px] font-bold text-foreground">Weight units</p>
        <SegmentedControl
          label="Weight units"
          value={unit}
          onChange={updateUnit}
          options={[
            { value: "KG", label: "Kilograms (kg)" },
            { value: "LB", label: "Pounds (lb)" },
          ]}
        />
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {saving ? "Saving…" : "Used everywhere, including your history."}
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-lg bg-muted px-4 py-3">
        <Label htmlFor="gym-mode-toggle" className="flex flex-col items-start gap-0.5 text-foreground">
          <span className="font-bold">Gym Mode during workouts</span>
          <span className="text-sm font-medium text-muted-foreground">Dark screen and bigger buttons while you train.</span>
        </Label>
        <Switch id="gym-mode-toggle" checked={gymMode} onCheckedChange={setGymMode} />
      </div>
    </div>
  );
}
