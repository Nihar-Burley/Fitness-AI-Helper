"use client";

import { useEffect, useState } from "react";
import { Search, Plus, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MUSCLE_LABELS, EQUIPMENT_LABELS } from "@/lib/exercises/taxonomy";
import type { ExerciseCardData } from "@/components/exercise/ExerciseCard";

export function ExercisePickerDialog({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (exerciseId: string) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ExerciseCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    const handle = setTimeout(() => {
      setLoading(true);
      const sp = new URLSearchParams();
      if (query) sp.set("q", query);
      sp.set("pageSize", "20");
      fetch(`/api/exercises?${sp.toString()}`)
        .then((r) => r.json())
        .then((data) => setResults(data.items ?? []))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(handle);
  }, [query]);

  const handleAdd = async (id: string) => {
    setAddingId(id);
    await onAdd(id);
    setAddingId(null);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 p-0 sm:max-w-lg" aria-describedby={undefined}>
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle>Add Exercise</DialogTitle>
        </DialogHeader>
        <div className="border-b border-border p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              autoFocus
              type="search"
              placeholder="Search exercises..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          {loading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-16 rounded-lg" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No exercises found.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {results.map((ex) => (
                <li
                  key={ex.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-accent/40"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{ex.name}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <Badge variant="secondary">{MUSCLE_LABELS[ex.primaryMuscle]}</Badge>
                      <Badge variant="secondary">{EQUIPMENT_LABELS[ex.equipment[0] ?? "OTHER"]}</Badge>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => handleAdd(ex.id)} disabled={addingId === ex.id} className="shrink-0">
                    {addingId === ex.id ? <Loader2 className="animate-spin" /> : <Plus />}
                    {addingId === ex.id ? "Adding..." : "Add"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
