"use client";

import { useEffect, useState } from "react";
import { X, Search, Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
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
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Add exercise to workout">
      <button aria-label="Close" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col overflow-hidden rounded-t-2xl bg-white dark:bg-slate-900 sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:h-[80vh] sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Add Exercise</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="border-b border-slate-200 p-3 dark:border-slate-800">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              autoFocus
              type="search"
              placeholder="Search exercises..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          {loading ? (
            <Spinner label="Searching exercises" />
          ) : results.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">No exercises found.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {results.map((ex) => (
                <li
                  key={ex.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 dark:text-white">{ex.name}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <Badge>{MUSCLE_LABELS[ex.primaryMuscle]}</Badge>
                      <Badge>{EQUIPMENT_LABELS[ex.equipment[0] ?? "OTHER"]}</Badge>
                    </div>
                  </div>
                  <button
                    onClick={() => handleAdd(ex.id)}
                    disabled={addingId === ex.id}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-orange-600 px-3 py-2 text-xs font-medium text-white hover:bg-orange-700 disabled:opacity-60"
                  >
                    <Plus className="size-3.5" aria-hidden />
                    {addingId === ex.id ? "Adding..." : "Add"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
