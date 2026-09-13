"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { FilterFields, EMPTY_FILTER_STATE, type FilterState } from "./FilterFields";
import {
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  MOVEMENT_PATTERN_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
} from "@/lib/exercises/taxonomy";
import type { Difficulty, Equipment, MovementPattern, MuscleGroup, SplitCategory } from "@prisma/client";

function stateFromParams(sp: URLSearchParams): FilterState {
  return {
    muscle: sp.getAll("muscle") as MuscleGroup[],
    equipment: sp.getAll("equipment") as Equipment[],
    split: (sp.get("split") as SplitCategory | null) ?? undefined,
    pattern: sp.getAll("pattern") as MovementPattern[],
    difficulty: sp.getAll("difficulty") as Difficulty[],
    equipmentOwnedOnly: sp.get("owned") === "1",
  };
}

function paramsFromState(q: string, state: FilterState): URLSearchParams {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  state.muscle.forEach((m) => sp.append("muscle", m));
  state.equipment.forEach((e) => sp.append("equipment", e));
  if (state.split) sp.set("split", state.split);
  state.pattern.forEach((p) => sp.append("pattern", p));
  state.difficulty.forEach((d) => sp.append("difficulty", d));
  if (state.equipmentOwnedOnly) sp.set("owned", "1");
  return sp;
}

export function ExerciseCatalogControls({
  resultCount,
  showEquipmentOwnedToggle,
}: {
  resultCount: number;
  showEquipmentOwnedToggle: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [filters, setFilters] = useState<FilterState>(() => stateFromParams(searchParams));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pushUrl = useCallback(
    (nextQuery: string, nextFilters: FilterState) => {
      const sp = paramsFromState(nextQuery, nextFilters);
      startTransition(() => {
        router.push(`${pathname}?${sp.toString()}`);
      });
    },
    [pathname, router]
  );

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
    setFilters(stateFromParams(searchParams));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  const handleSearchChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => pushUrl(value, filters), 350);
  };

  const handleFilterChange = (next: FilterState) => {
    setFilters(next);
    pushUrl(query, next);
  };

  const clearAll = () => {
    setQuery("");
    setFilters(EMPTY_FILTER_STATE);
    pushUrl("", EMPTY_FILTER_STATE);
  };

  const chips: { key: string; label: string; onRemove: () => void }[] = [
    ...filters.muscle.map((m) => ({
      key: `muscle-${m}`,
      label: MUSCLE_LABELS[m],
      onRemove: () => handleFilterChange({ ...filters, muscle: filters.muscle.filter((v) => v !== m) }),
    })),
    ...filters.equipment.map((e) => ({
      key: `equipment-${e}`,
      label: EQUIPMENT_LABELS[e],
      onRemove: () => handleFilterChange({ ...filters, equipment: filters.equipment.filter((v) => v !== e) }),
    })),
    ...(filters.split
      ? [
          {
            key: "split",
            label: SPLIT_LABELS[filters.split],
            onRemove: () => handleFilterChange({ ...filters, split: undefined }),
          },
        ]
      : []),
    ...filters.pattern.map((p) => ({
      key: `pattern-${p}`,
      label: MOVEMENT_PATTERN_LABELS[p],
      onRemove: () => handleFilterChange({ ...filters, pattern: filters.pattern.filter((v) => v !== p) }),
    })),
    ...filters.difficulty.map((d) => ({
      key: `difficulty-${d}`,
      label: DIFFICULTY_LABELS[d],
      onRemove: () => handleFilterChange({ ...filters, difficulty: filters.difficulty.filter((v) => v !== d) }),
    })),
    ...(filters.equipmentOwnedOnly
      ? [
          {
            key: "owned",
            label: "My equipment only",
            onRemove: () => handleFilterChange({ ...filters, equipmentOwnedOnly: false }),
          },
        ]
      : []),
  ];

  const activeCount = chips.length;

  return (
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            role="searchbox"
            aria-label="Search exercises"
            placeholder="Search exercises... (e.g. upper chest, dumbbell shoulder)"
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white gym:border-neutral-700 gym:bg-neutral-950 gym:text-white"
          />
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="relative flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-700 md:hidden dark:border-slate-700 dark:text-slate-200"
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          Filters
          {activeCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-orange-600 text-[11px] font-semibold text-white">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
          {resultCount} {resultCount === 1 ? "exercise" : "exercises"}
        </p>
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.onRemove}
            className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {chip.label}
            <X className="size-3" aria-hidden />
          </button>
        ))}
        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-medium text-orange-700 underline-offset-2 hover:underline dark:text-orange-400"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Desktop sidebar */}
      <div className="hidden md:block">
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <FilterFields
            state={filters}
            onChange={handleFilterChange}
            showEquipmentOwnedToggle={showEquipmentOwnedToggle}
          />
        </div>
      </div>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Filter exercises">
          <button
            aria-label="Close filters"
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(env(safe-area-inset-bottom)+16px)] dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Filters</h2>
              <button
                onClick={() => setDrawerOpen(false)}
                aria-label="Close"
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <FilterFields
              state={filters}
              onChange={handleFilterChange}
              showEquipmentOwnedToggle={showEquipmentOwnedToggle}
            />
            <button
              onClick={() => setDrawerOpen(false)}
              className="mt-5 w-full rounded-lg bg-orange-600 py-3 font-medium text-white"
            >
              Show {resultCount} results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
