"use client";

import * as React from "react";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, ChevronDown, LayoutGrid, List, Loader2, SlidersHorizontal, X } from "lucide-react";
import type { Difficulty, Equipment, ExerciseCategory, MovementPattern, MuscleGroup, SplitCategory } from "@prisma/client";

import {
  ALL_DIFFICULTIES,
  ALL_EQUIPMENT,
  ALL_MOVEMENT_PATTERNS,
  ALL_MUSCLE_GROUPS,
  CATEGORY_SHORT_LABELS,
  DIFFICULTY_LABELS,
  EQUIPMENT_LABELS,
  MOVEMENT_PATTERN_LABELS,
  MUSCLE_LABELS,
  QUICK_MUSCLE_CATEGORIES,
  SPLIT_LABELS,
} from "@/lib/exercises/taxonomy";
import type { ExerciseSort } from "@/lib/exercises/search";
import type { FacetCounts } from "@/lib/exercises/facets";
import {
  EMPTY_FILTER_STATE,
  activeFilterCount,
  paramsFromState,
  sortFromParams,
  stateFromParams,
  toggleValue,
  viewFromParams,
  type FilterState,
  type ViewMode,
} from "@/lib/exercises/filterState";
import { SearchBar } from "@/components/ui/search-bar";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FacetOptionList, FacetSegments, type FacetOption } from "./FacetOptions";
import { cn } from "@/lib/utils";

const SORT_LABELS: Record<ExerciseSort, string> = {
  "name-asc": "A to Z",
  "name-desc": "Z to A",
  "difficulty-asc": "Easiest first",
  "difficulty-desc": "Hardest first",
};

const TYPE_OPTIONS: (ExerciseCategory | undefined)[] = [undefined, "STRENGTH", "MOBILITY", "CARDIO"];
const SPLITS: SplitCategory[] = ["PUSH", "PULL", "LEGS"];

function options<T extends string>(values: readonly T[], labels: Record<T, string>, counts: Partial<Record<T, number>>): FacetOption<T>[] {
  return values.map((value) => ({ value, label: labels[value], count: counts[value] ?? 0 }));
}

function groupActive(state: FilterState, muscles: readonly MuscleGroup[]) {
  return muscles.every((m) => state.muscle.includes(m));
}

function summary(values: readonly string[], labels: Record<string, string>) {
  if (values.length === 0) return undefined;
  return values.length === 1 ? labels[values[0]] : `${values.length} selected`;
}

// Desktop-only wording (longer placeholder); the server and phones get the short one.
const DESKTOP_QUERY = "(min-width: 1024px)";
function useIsDesktop() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(DESKTOP_QUERY);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false
  );
}

const pillBase = "flex h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold transition-colors";

/** Desktop filter-bar menu: a pill that opens a one-column list with Clear and "Show N". */
function FilterMenu({
  label,
  selectedLabel,
  active,
  resultCount,
  isPending,
  onClear,
  wide,
  children,
}: {
  label: string;
  selectedLabel?: string;
  active: boolean;
  resultCount: number;
  isPending: boolean;
  onClear: () => void;
  wide?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            pillBase,
            "data-[state=open]:border-foreground",
            active ? "border-transparent bg-primary-soft text-primary" : "bg-card hover:border-muted-foreground"
          )}
        >
          {selectedLabel ? `${label}: ${selectedLabel}` : label}
          <ChevronDown className="size-3.5" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className={cn("flex max-h-[min(460px,70vh)] flex-col rounded-[18px] p-2.5", wide ? "w-[300px]" : "w-[270px]")}>
        <div className="min-h-0 overflow-y-auto">{children}</div>
        <div className="mt-1.5 flex gap-2 border-t pt-2.5">
          <Button variant="secondary" size="sm" className="h-10 flex-1" onClick={onClear} disabled={!active}>
            Clear
          </Button>
          <Button size="sm" className="h-10 flex-[1.4]" onClick={() => setOpen(false)} disabled={isPending}>
            {isPending ? <Loader2 className="animate-spin" aria-label="Updating" /> : `Show ${resultCount}`}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Catalog search and filters, redesign round 2 (Design A layout). The URL is the source of truth:
 * each change pushes new search params and the server re-renders the results and facet counts.
 * Desktop: title, search, sort and layout, then a filter bar of menus with the result count at
 * its end. Phone: title with the library size, search, then Filters and muscle chips.
 */
export function ExerciseCatalogControls({
  resultCount,
  libraryTotal,
  showEquipmentOwnedToggle,
  facets,
  children,
}: {
  resultCount: number;
  libraryTotal: number;
  showEquipmentOwnedToggle: boolean;
  facets: FacetCounts;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const isDesktop = useIsDesktop();

  const urlKey = searchParams.toString();
  const sort = sortFromParams(searchParams);
  const view = viewFromParams(searchParams);

  // Search text and filters are mirrored locally so taps and typing apply instantly (and quick
  // successive taps build on each other); they resync whenever the URL changes, e.g. on Back.
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [filters, setLocalFilters] = useState<FilterState>(() => stateFromParams(searchParams));
  const [syncedKey, setSyncedKey] = useState(urlKey);
  if (urlKey !== syncedKey) {
    setSyncedKey(urlKey);
    setQuery(searchParams.get("q") ?? "");
    setLocalFilters(stateFromParams(searchParams));
  }
  const [sheetOpen, setSheetOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const push = (nextQuery: string, next: FilterState, nextSort: ExerciseSort = sort, nextView: ViewMode = view) => {
    const qs = paramsFromState(nextQuery, next, nextSort, nextView).toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  const setFilters = (next: FilterState) => {
    setLocalFilters(next);
    push(query, next);
  };

  // "/" focuses search from anywhere on the page unless the user is already typing.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const onSearch = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => push(value, filters), 350);
  };

  const toggleGroup = (muscles: readonly MuscleGroup[]) => {
    const on = groupActive(filters, muscles);
    setFilters({
      ...filters,
      muscle: on ? filters.muscle.filter((m) => !muscles.includes(m)) : [...new Set([...filters.muscle, ...muscles])],
    });
  };

  const muscleOptions = options(ALL_MUSCLE_GROUPS, MUSCLE_LABELS, facets.muscle);
  // Most common equipment first, as in the design; muscles keep their anatomical order.
  const equipmentOptions = options(ALL_EQUIPMENT, EQUIPMENT_LABELS, facets.equipment).sort((a, b) => b.count - a.count);
  const levelOptions = options(ALL_DIFFICULTIES, DIFFICULTY_LABELS, facets.difficulty);
  const patternOptions = options(ALL_MOVEMENT_PATTERNS, MOVEMENT_PATTERN_LABELS, facets.pattern);
  const splitOptions = options(SPLITS, SPLIT_LABELS, facets.split);
  const showSplit = filters.category !== "MOBILITY" && filters.category !== "CARDIO";

  const sheetCount = activeFilterCount(filters);
  const resultLabel = `${resultCount} ${resultCount === 1 ? "exercise" : "exercises"}`;
  // "47 chest exercises" when exactly one muscle group chip is the only filter, as in the design.
  const onlyGroup =
    sheetCount === filters.muscle.length
      ? QUICK_MUSCLE_CATEGORIES.find((g) => g.muscles.length === filters.muscle.length && groupActive(filters, g.muscles))
      : undefined;
  const phoneResultLabel = onlyGroup
    ? `${resultCount} ${onlyGroup.label.toLowerCase()} ${resultCount === 1 ? "exercise" : "exercises"}`
    : resultLabel;

  const ownedSwitch = (size: "sm" | "default") =>
    showEquipmentOwnedToggle && (
      <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 text-sm font-semibold">
        <Switch
          checked={filters.equipmentOwnedOnly}
          onCheckedChange={(checked) => setFilters({ ...filters, equipmentOwnedOnly: checked })}
          aria-label="Only exercises I can do with my equipment"
          className={size === "sm" ? "h-6 w-10 [&>span]:size-[18px] [&>span[data-state=checked]]:translate-x-[18px]" : undefined}
        />
        Only my equipment
      </label>
    );

  const sortMenu = (variant: "button" | "text") => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {variant === "button" ? (
          <Button variant="outline" size="sm" className="h-11" aria-label={`Sort: ${SORT_LABELS[sort]}`}>
            <ArrowUpDown aria-hidden />
            {SORT_LABELS[sort]}
          </Button>
        ) : (
          <button
            type="button"
            aria-label={`Sort: ${SORT_LABELS[sort]}`}
            className="flex min-h-11 items-center gap-1 rounded-lg px-1 text-[13px] font-semibold text-muted-foreground hover:text-foreground"
          >
            {SORT_LABELS[sort]}
            <ChevronDown className="size-3.5" aria-hidden />
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuRadioGroup value={sort} onValueChange={(v) => push(query, filters, v as ExerciseSort)}>
          {(Object.keys(SORT_LABELS) as ExerciseSort[]).map((s) => (
            <DropdownMenuRadioItem key={s} value={s}>
              {SORT_LABELS[s]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const segmented = (
    items: { key: string; label: React.ReactNode; active: boolean; onClick: () => void; ariaLabel?: string }[],
    groupLabel: string,
    className?: string
  ) => (
    <div role="group" aria-label={groupLabel} className={cn("flex gap-0.5 rounded-[14px] bg-secondary p-[3px]", className)}>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          aria-pressed={item.active}
          aria-label={item.ariaLabel}
          onClick={item.onClick}
          className={cn(
            "flex min-h-[38px] flex-1 items-center justify-center rounded-[11px] px-3.5 text-[13.5px] font-bold transition-colors",
            item.active ? "bg-card text-foreground shadow-[0_1px_3px_rgb(0_0_0/0.08)]" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  const typeItems = (onPick: (type: ExerciseCategory | undefined) => void) =>
    TYPE_OPTIONS.map((type) => ({
      key: type ?? "ALL",
      label: type ? CATEGORY_SHORT_LABELS[type] : "All",
      active: filters.category === type,
      onClick: () => onPick(type),
    }));
  const pickType = (type: ExerciseCategory | undefined) =>
    setFilters({ ...filters, category: type, split: type && type !== "STRENGTH" ? undefined : filters.split });

  const viewItems = (["grid", "list"] as const).map((v) => {
    const Icon = v === "grid" ? LayoutGrid : List;
    return {
      key: v,
      label: <Icon className="size-4" aria-hidden />,
      ariaLabel: v === "grid" ? "Picture grid" : "List",
      active: view === v,
      onClick: () => push(query, filters, sort, v),
    };
  });

  return (
    <div className="flex flex-col gap-3.5">
      {/* Title (+ library size on phone), search, sort and layout (desktop) */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-2xl font-bold lg:text-[28px]">Exercises</h1>
          <span className="text-[13px] tabular-nums text-muted-foreground lg:hidden">{libraryTotal} in the library</span>
        </div>
        <SearchBar
          ref={searchRef}
          size="lg"
          value={query}
          onChange={(e) => onSearch(e.target.value)}
          onClear={() => onSearch("")}
          aria-label="Search exercises"
          placeholder={isDesktop ? `Search ${libraryTotal} exercises, e.g. “upper chest” or “dumbbell shoulder”` : "Search “upper chest”"}
          shortcutHint={isDesktop ? "/" : undefined}
          containerClassName="lg:ml-3 lg:max-w-[560px] lg:flex-1"
          className="h-[52px] rounded-[18px] border-border bg-card hover:bg-card"
        />
        <div className="hidden items-center gap-2 lg:ml-auto lg:flex">
          {sortMenu("button")}
          {segmented(viewItems, "Layout")}
        </div>
      </div>

      {/* Filter bar (desktop) / chip row (phone), then the one result count */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
        <div className="-mx-4 flex w-full gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
          <button type="button" onClick={() => setSheetOpen(true)} aria-haspopup="dialog" className={cn(pillBase, "bg-card")}>
            <SlidersHorizontal className="size-4" aria-hidden />
            Filters
            {sheetCount > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] text-primary-foreground tabular-nums">
                {sheetCount}
              </span>
            )}
          </button>
          {QUICK_MUSCLE_CATEGORIES.map((group) => {
            const on = groupActive(filters, group.muscles);
            return (
              <button
                key={group.label}
                type="button"
                aria-pressed={on}
                onClick={() => toggleGroup(group.muscles)}
                className={cn(pillBase, on ? "border-transparent bg-primary text-primary-foreground" : "bg-card")}
              >
                {group.label}
                {on && <X className="size-3.5" aria-hidden />}
              </button>
            );
          })}
        </div>

        <div className="hidden flex-wrap items-center gap-2 lg:flex">
          {segmented(typeItems(pickType), "Exercise type")}
          <FilterMenu
            label="Muscle"
            selectedLabel={summary(filters.split ? [...filters.muscle, filters.split] : filters.muscle, { ...MUSCLE_LABELS, ...SPLIT_LABELS })}
            active={filters.muscle.length > 0 || !!filters.split}
            resultCount={resultCount}
            isPending={isPending}
            onClear={() => setFilters({ ...filters, muscle: [], split: undefined })}
            wide
          >
            {showSplit && (
              <div className="mb-1.5">
                <FacetSegments label="Push, pull or legs" options={splitOptions} value={filters.split} onChange={(split) => setFilters({ ...filters, split })} />
              </div>
            )}
            <FacetOptionList label="Muscle" options={muscleOptions} selected={filters.muscle} onToggle={(m: MuscleGroup) => setFilters({ ...filters, muscle: toggleValue(filters.muscle, m) })} />
          </FilterMenu>
          <FilterMenu
            label="Equipment"
            selectedLabel={summary(filters.equipment, EQUIPMENT_LABELS)}
            active={filters.equipment.length > 0}
            resultCount={resultCount}
            isPending={isPending}
            onClear={() => setFilters({ ...filters, equipment: [] })}
          >
            <FacetOptionList label="Equipment" options={equipmentOptions} selected={filters.equipment} onToggle={(e: Equipment) => setFilters({ ...filters, equipment: toggleValue(filters.equipment, e) })} />
          </FilterMenu>
          <FilterMenu
            label="Level"
            selectedLabel={summary(filters.difficulty, DIFFICULTY_LABELS)}
            active={filters.difficulty.length > 0}
            resultCount={resultCount}
            isPending={isPending}
            onClear={() => setFilters({ ...filters, difficulty: [] })}
          >
            <FacetOptionList label="Level" options={levelOptions} selected={filters.difficulty} onToggle={(d: Difficulty) => setFilters({ ...filters, difficulty: toggleValue(filters.difficulty, d) })} />
          </FilterMenu>
          <FilterMenu
            label="Movement"
            selectedLabel={summary(filters.pattern, MOVEMENT_PATTERN_LABELS)}
            active={filters.pattern.length > 0}
            resultCount={resultCount}
            isPending={isPending}
            onClear={() => setFilters({ ...filters, pattern: [] })}
            wide
          >
            <FacetOptionList label="Movement" options={patternOptions} selected={filters.pattern} onToggle={(p: MovementPattern) => setFilters({ ...filters, pattern: toggleValue(filters.pattern, p) })} />
          </FilterMenu>
          <div className="ml-2">{ownedSwitch("sm")}</div>
        </div>

        <p className="flex flex-1 items-center gap-2 text-sm font-bold tabular-nums lg:ml-auto lg:flex-none lg:text-muted-foreground" aria-live="polite">
          {phoneResultLabel === resultLabel ? (
            resultLabel
          ) : (
            <>
              <span className="lg:hidden">{phoneResultLabel}</span>
              <span className="hidden lg:inline">{resultLabel}</span>
            </>
          )}
          {isPending && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Updating" />}
        </p>
        <div className="lg:hidden">{sortMenu("text")}</div>
      </div>

      <div aria-busy={isPending} className={cn("transition-opacity", isPending && "opacity-60")}>
        {children}
      </div>

      {/* Phone filter sheet: every option with its count */}
      <Drawer open={sheetOpen} onOpenChange={setSheetOpen}>
        <DrawerContent>
          <DrawerHeader className="flex-row items-center justify-between">
            <DrawerTitle>Filters</DrawerTitle>
            <DrawerDescription className="sr-only">Narrow the exercise list. Each option shows how many exercises it gives.</DrawerDescription>
            {(sheetCount > 0 || filters.category) && (
              <button type="button" onClick={() => setFilters(EMPTY_FILTER_STATE)} className="min-h-11 px-1 text-sm font-bold text-primary">
                Clear all
              </button>
            )}
          </DrawerHeader>
          <div className="flex min-h-0 flex-col gap-5 overflow-y-auto px-4 pb-3">
            <section className="flex flex-col gap-2">
              <h3 className="px-1 text-sm font-bold text-muted-foreground">Type</h3>
              {segmented(typeItems(pickType), "Type")}
            </section>
            {showSplit && (
              <section className="flex flex-col gap-2">
                <h3 className="px-1 text-sm font-bold text-muted-foreground">Push, pull or legs</h3>
                <FacetSegments label="Push, pull or legs" options={splitOptions} value={filters.split} onChange={(split) => setFilters({ ...filters, split })} />
              </section>
            )}
            <section className="flex flex-col gap-1">
              <h3 className="px-1 text-sm font-bold text-muted-foreground">Muscle</h3>
              <FacetOptionList label="Muscle" columns={2} options={muscleOptions} selected={filters.muscle} onToggle={(m: MuscleGroup) => setFilters({ ...filters, muscle: toggleValue(filters.muscle, m) })} />
            </section>
            <section className="flex flex-col gap-1">
              <h3 className="px-1 text-sm font-bold text-muted-foreground">Equipment</h3>
              {showEquipmentOwnedToggle && <div className="px-1">{ownedSwitch("default")}</div>}
              <FacetOptionList label="Equipment" columns={2} options={equipmentOptions} selected={filters.equipment} onToggle={(e: Equipment) => setFilters({ ...filters, equipment: toggleValue(filters.equipment, e) })} />
            </section>
            <section className="flex flex-col gap-1">
              <h3 className="px-1 text-sm font-bold text-muted-foreground">Level</h3>
              <FacetOptionList label="Level" options={levelOptions} selected={filters.difficulty} onToggle={(d: Difficulty) => setFilters({ ...filters, difficulty: toggleValue(filters.difficulty, d) })} />
            </section>
            <section className="flex flex-col gap-1">
              <h3 className="px-1 text-sm font-bold text-muted-foreground">Movement</h3>
              <FacetOptionList label="Movement" columns={2} options={patternOptions} selected={filters.pattern} onToggle={(p: MovementPattern) => setFilters({ ...filters, pattern: toggleValue(filters.pattern, p) })} />
            </section>
            <section className="flex flex-col gap-2">
              <h3 className="px-1 text-sm font-bold text-muted-foreground">Show as</h3>
              {segmented(
                viewItems.map((item) => ({ ...item, label: item.key === "grid" ? "Pictures" : "List", ariaLabel: undefined })),
                "Show as"
              )}
            </section>
          </div>
          <div className="border-t px-4 pt-3">
            <Button className="w-full" onClick={() => setSheetOpen(false)} disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
              {isPending ? "Updating…" : `Show ${resultLabel}`}
            </Button>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
