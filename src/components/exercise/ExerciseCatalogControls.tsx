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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";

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
    <div className="mb-5 flex flex-col gap-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            role="searchbox"
            aria-label="Search exercises"
            placeholder="Search exercises... (e.g. upper chest, dumbbell shoulder)"
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button variant="outline" className="relative md:hidden" onClick={() => setDrawerOpen(true)}>
          <SlidersHorizontal className="size-4" aria-hidden />
          Filters
          {activeCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
              {activeCount}
            </span>
          )}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {resultCount} {resultCount === 1 ? "exercise" : "exercises"}
        </p>
        {chips.map((chip) => (
          <Badge
            key={chip.key}
            variant="secondary"
            asChild
            className="cursor-pointer transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <button type="button" onClick={chip.onRemove}>
              {chip.label}
              <X className="size-3" aria-hidden />
            </button>
          </Badge>
        ))}
        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-medium text-primary underline-offset-2 hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Desktop sidebar */}
      <div className="hidden md:block">
        <div className="rounded-xl border border-border bg-card p-4">
          <FilterFields
            state={filters}
            onChange={handleFilterChange}
            showEquipmentOwnedToggle={showEquipmentOwnedToggle}
          />
        </div>
      </div>

      {/* Mobile drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="bottom" className="md:hidden">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <ScrollArea className="max-h-[60vh] px-5">
            <FilterFields
              state={filters}
              onChange={handleFilterChange}
              showEquipmentOwnedToggle={showEquipmentOwnedToggle}
            />
          </ScrollArea>
          <SheetFooter>
            <Button size="lg" className="w-full" onClick={() => setDrawerOpen(false)}>
              Show {resultCount} results
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
