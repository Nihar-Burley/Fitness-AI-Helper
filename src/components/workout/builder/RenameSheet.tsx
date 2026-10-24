"use client";

import { useId, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ResponsiveSheet } from "./ResponsiveSheet";

/** Rename a workout and edit its notes (Workout.description). Limits match updateWorkoutSchema. */
export function RenameSheet({
  open,
  onOpenChange,
  name,
  description,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  description: string | null;
  /** Resolves true when saved. */
  onSave: (value: { name: string; description: string | null }) => Promise<boolean>;
}) {
  const id = useId();
  const [draftName, setDraftName] = useState(name);
  const [draftNotes, setDraftNotes] = useState(description ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setDraftName(name);
      setDraftNotes(description ?? "");
      setError(null);
    }
    onOpenChange(next);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) {
      setError("Give your workout a name.");
      return;
    }
    setSaving(true);
    const ok = await onSave({ name: trimmed, description: draftNotes.trim() || null });
    setSaving(false);
    if (ok) onOpenChange(false);
  };

  return (
    <ResponsiveSheet open={open} onOpenChange={handleOpenChange} title="Rename workout" description="Change the name and notes of this workout.">
      <form onSubmit={submit} noValidate className="flex flex-col gap-3.5 pb-2">
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-name`}>Name</Label>
          <Input
            id={`${id}-name`}
            value={draftName}
            maxLength={100}
            autoComplete="off"
            onChange={(e) => {
              setDraftName(e.target.value);
              setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          {error && (
            <p id={`${id}-error`} className="text-sm font-semibold text-destructive">
              {error}
            </p>
          )}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-notes`}>
            Notes <span className="font-medium text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id={`${id}-notes`}
            value={draftNotes}
            maxLength={500}
            rows={3}
            placeholder="What this workout is for"
            onChange={(e) => setDraftNotes(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={saving} className="h-[50px] w-full">
          {saving && <Loader2 className="animate-spin" />}
          {saving ? "Saving..." : "Save"}
        </Button>
      </form>
    </ResponsiveSheet>
  );
}
