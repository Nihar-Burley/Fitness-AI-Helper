"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";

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
  container,
}: {
  exerciseName: string;
  initial: Prescription;
  onClose: () => void;
  onSave: (value: Prescription) => Promise<void>;
  /** Render into a specific DOM node (e.g. the Gym Mode container) instead of document.body. */
  container?: HTMLElement | null;
}) {
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(value);
    setSaving(false);
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent container={container} side="bottom" className="sm:mx-auto sm:max-w-sm sm:rounded-2xl">
        <SheetHeader>
          <SheetTitle>{exerciseName}</SheetTitle>
        </SheetHeader>

        <div className="grid grid-cols-2 gap-3 px-5">
          <div className="grid gap-1.5">
            <Label htmlFor="rx-sets">Sets</Label>
            <Input
              id="rx-sets"
              type="number"
              min={1}
              max={20}
              value={value.targetSets}
              onChange={(e) => setValue({ ...value, targetSets: Number(e.target.value) })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="rx-rest">Rest (sec)</Label>
            <Input
              id="rx-rest"
              type="number"
              min={0}
              max={900}
              step={15}
              value={value.restSeconds}
              onChange={(e) => setValue({ ...value, restSeconds: Number(e.target.value) })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="rx-rep-min">Rep min</Label>
            <Input
              id="rx-rep-min"
              type="number"
              min={1}
              max={100}
              value={value.targetRepMin}
              onChange={(e) => setValue({ ...value, targetRepMin: Number(e.target.value) })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="rx-rep-max">Rep max</Label>
            <Input
              id="rx-rep-max"
              type="number"
              min={1}
              max={100}
              value={value.targetRepMax}
              onChange={(e) => setValue({ ...value, targetRepMax: Number(e.target.value) })}
            />
          </div>
          <div className="col-span-2 grid gap-1.5">
            <Label htmlFor="rx-weight">Target weight (kg, optional)</Label>
            <Input
              id="rx-weight"
              type="number"
              min={0}
              max={2000}
              step={0.5}
              value={value.targetWeight ?? ""}
              onChange={(e) => setValue({ ...value, targetWeight: e.target.value ? Number(e.target.value) : null })}
            />
          </div>
          <div className="col-span-2 grid gap-1.5">
            <Label htmlFor="rx-notes">Notes (optional)</Label>
            <Textarea
              id="rx-notes"
              rows={2}
              value={value.notes ?? ""}
              onChange={(e) => setValue({ ...value, notes: e.target.value || null })}
            />
          </div>
        </div>

        <SheetFooter>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
