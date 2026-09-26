"use client";

import * as React from "react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  ArrowUpDown,
  BarChart3,
  ChevronRight,
  Dumbbell,
  LayoutGrid,
  List,
  PanelLeftClose,
  SlidersHorizontal,
  Target,
  X,
  type LucideIcon,
} from "lucide-react";
import { FilterFields, FilterPill, toggleValue, EMPTY_FILTER_STATE, type FilterState } from "./FilterFields";
import {
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  MOVEMENT_PATTERN_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
  ALL_MUSCLE_GROUPS,
  ALL_EQUIPMENT,
  ALL_DIFFICULTIES,
} from "@/lib/exercises/taxonomy";
import type { Difficulty, Equipment, ExerciseCategory, MovementPattern, MuscleGroup, SplitCategory } from "@prisma/client";
import { ALL_CATEGORIES, CATEGORY_SHORT_LABELS } from "@/lib/exercises/taxonomy";
import { SORT_OPTIONS, type ExerciseSort } from "@/lib/exercises/search";
import { SearchBar } from "@/components/ui/search-bar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const SORT_LABELS: Record<ExerciseSort, string> = {
  "name-asc": "Name (A–Z)",
  "name-desc": "Name (Z–A)",
  "difficulty-asc": "Difficulty (Easy → Hard)",
  "difficulty-desc": "Difficulty (Hard → Easy)",
};

type ViewMode = "grid" | "list";

function stateFromParams(sp: URLSearchParams): FilterState {
  return {
    muscle: sp.getAll("muscle") as MuscleGroup[],
    equipment: sp.getAll("equipment") as Equipment[],
    split: (sp.get("split") as SplitCategory | null) ?? undefined,
    category: (ALL_CATEGORIES as string[]).includes(sp.get("category") ?? "")
      ? (sp.get("category") as ExerciseCategory)
      : undefined,
    pattern: sp.getAll("pattern") as MovementPattern[],
    difficulty: sp.getAll("difficulty") as Difficulty[],
    equipmentOwnedOnly: sp.get("owned") === "1",
  };
}

function sortFromParams(sp: URLSearchParams): ExerciseSort {
  const raw = sp.get("sort");
  return (SORT_OPTIONS as readonly string[]).includes(raw ?? "") ? (raw as ExerciseSort) : "name-asc";
}

function viewFromParams(sp: URLSearchParams): ViewMode {
  return sp.get("view") === "list" ? "list" : "grid";
}

function paramsFromState(q: string, state: FilterState, sort: ExerciseSort, view: ViewMode): URLSearchParams {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  state.muscle.forEach((m) => sp.append("muscle", m));
  state.equipment.forEach((e) => sp.append("equipment", e));
  if (state.split) sp.set("split", state.split);
  if (state.category) sp.set("category", state.category);
  state.pattern.forEach((p) => sp.append("pattern", p));
  state.difficulty.forEach((d) => sp.append("difficulty", d));
  if (state.equipmentOwnedOnly) sp.set("owned", "1");
  if (sort !== "name-asc") sp.set("sort", sort);
  if (view !== "grid") sp.set("view", view);
  return sp;
}

const RailButton = React.forwardRef<
  HTMLButtonElement,
  React.ComponentProps<"button"> & { icon: LucideIcon; label: string; active?: boolean; badge?: number }
>(function RailButton({ icon: Icon, label, active, badge, className, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      title={label}
      aria-label={label}
      className={cn(
        "relative flex size-10 items-center justify-center rounded-lg border transition-colors",
        active
          ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
          : "border-transparent bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        className
      )}
      {...props}
    >
      <Icon className="size-4" aria-hidden />
      {!!badge && badge > 0 && (
        <span className="absolute -top-1.5 -right-1.5 flex size-4.5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
          {badge}
        </span>
      )}
    </button>
  );
});

// Owns the filter/search/sort/view state and lays out the page around it: a persistent filters
// sidebar on the left (desktop) with the search bar, active-filter chips, and `children` (the
// results grid) filling the remaining width - collapsing to a compact icon rail (quick popovers
// for the most-used facets, plus sort and view) on desktop, or a search bar + "Filters" button
// that opens a bottom sheet on narrower screens, where there's no room for a permanent sidebar.
export function ExerciseCatalogControls({
  resultCount,
  showEquipmentOwnedToggle,
  children,
}: {
  resultCount: number;
  showEquipmentOwnedToggle: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [filters, setFilters] = useState<FilterState>(() => stateFromParams(searchParams));
  const [sort, setSort] = useState<ExerciseSort>(() => sortFromParams(searchParams));
  const [view, setView] = useState<ViewMode>(() => viewFromParams(searchParams));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const pushUrl = useCallback(
    (nextQuery: string, nextFilters: FilterState, nextSort: ExerciseSort, nextView: ViewMode) => {
      const sp = paramsFromState(nextQuery, nextFilters, nextSort, nextView);
      startTransition(() => {
        router.push(`${pathname}?${sp.toString()}`);
      });
    },
    [pathname, router]
  );

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
    setFilters(stateFromParams(searchParams));
    setSort(sortFromParams(searchParams));
    setView(viewFromParams(searchParams));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  // "/" focuses the search field from anywhere on the page, unless the user is already typing
  // somewhere else - a common quick-search convention, surfaced via the search bar's own hint.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const handleSearchChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => pushUrl(value, filters, sort, view), 350);
  };

  const handleFilterChange = (next: FilterState) => {
    setFilters(next);
    pushUrl(query, next, sort, view);
  };

  const handleSortChange = (next: ExerciseSort) => {
    setSort(next);
    pushUrl(query, filters, next, view);
  };

  const handleViewChange = (next: ViewMode) => {
    setView(next);
    pushUrl(query, filters, sort, next);
  };

  const clearAll = () => {
    setQuery("");
    setFilters(EMPTY_FILTER_STATE);
    pushUrl("", EMPTY_FILTER_STATE, sort, view);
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
  const ViewIcon = view === "grid" ? LayoutGrid : List;

  const sortMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <RailButton icon={ArrowUpDown} label="Sort" active={sort !== "name-asc"} />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="start" className="w-56">
        <DropdownMenuRadioGroup value={sort} onValueChange={(v) => handleSortChange(v as ExerciseSort)}>
          {SORT_OPTIONS.map((opt) => (
            <DropdownMenuRadioItem key={opt} value={opt}>
              {SORT_LABELS[opt]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3">
        <div className="flex justify-center gap-2">
          <SearchBar
            ref={searchRef}
            size="lg"
            className="h-16"
            role="searchbox"
            aria-label="Search exercises"
            placeholder="Search exercises... (e.g. upper chest, dumbbell shoulder)"
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
            onClear={() => handleSearchChange("")}
            leadingVariant="accent"
            shortcutHint="/"
            containerClassName="flex-1 lg:max-w-[55%]"
          />
          <Button
            variant="outline"
            size="lg"
            className="relative lg:hidden"
            onClick={() => setDrawerOpen(true)}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            Filters
            {activeCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                {activeCount}
              </span>
            )}
          </Button>
        </div>

        <div role="group" aria-label="Exercise type" className="flex gap-1.5 overflow-x-auto pb-0.5">
          {([undefined, ...ALL_CATEGORIES] as (ExerciseCategory | undefined)[]).map((category) => {
            const selected = filters.category === category;
            return (
              <button
                key={category ?? "all"}
                type="button"
                aria-pressed={selected}
                onClick={() => handleFilterChange({ ...filters, category })}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {category ? CATEGORY_SHORT_LABELS[category] : "All"}
              </button>
            );
          })}
        </div>

        <div
          className={cn(
            "flex flex-wrap items-center gap-2",
            activeCount > 0 && "rounded-lg border border-border/60 bg-muted/25 px-3 py-2"
          )}
        >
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
          <div className="ml-auto flex items-center gap-1">
            {activeCount > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="mr-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
              >
                Clear all
              </button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Sort"
                  title="Sort"
                  className={cn(sort !== "name-asc" && "text-primary")}
                >
                  <ArrowUpDown className="size-4" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuRadioGroup value={sort} onValueChange={(v) => handleSortChange(v as ExerciseSort)}>
                  {SORT_OPTIONS.map((opt) => (
                    <DropdownMenuRadioItem key={opt} value={opt}>
                      {SORT_LABELS[opt]}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={view === "grid" ? "Switch to list view" : "Switch to grid view"}
              title={view === "grid" ? "Switch to list view" : "Switch to grid view"}
              className={cn(view === "list" && "text-primary")}
              onClick={() => handleViewChange(view === "grid" ? "list" : "grid")}
            >
              <ViewIcon className="size-4" aria-hidden />
            </Button>
          </div>
        </div>
      </div>

      <div
        className={cn(
          "lg:grid lg:items-start lg:gap-8",
          collapsed ? "lg:grid-cols-[56px_1fr]" : "lg:grid-cols-[20%_1fr]"
        )}
      >
        {/* Left filters sidebar - desktop only, a bottom sheet (below) covers narrower screens.
            Collapsible: a compact icon rail keeps the most-used facets (muscle, equipment,
            difficulty) one click away as popovers without permanently eating into the grid's
            width, plus quick expand/sort/view controls. */}
        <aside className="hidden lg:sticky lg:top-24 lg:block">
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-card p-2">
            <RailButton
              icon={ChevronRight}
              label="Expand filters"
              active
              badge={activeCount}
              onClick={() => setCollapsed(false)}
            />

            <div className="my-0.5 h-px w-6 bg-border" aria-hidden />

            <RailButton
              icon={ViewIcon}
              label={view === "grid" ? "Switch to list view" : "Switch to grid view"}
              onClick={() => handleViewChange(view === "grid" ? "list" : "grid")}
            />

            <Popover>
              <PopoverTrigger asChild>
                <RailButton icon={Target} label="Muscle" active={filters.muscle.length > 0} badge={filters.muscle.length} />
              </PopoverTrigger>
              <PopoverContent side="right" align="start" className="w-72">
                <p className="mb-2.5 text-sm font-semibold text-foreground">Muscle</p>
                <div className="flex max-h-72 flex-wrap gap-2 overflow-y-auto">
                  {ALL_MUSCLE_GROUPS.map((m) => (
                    <FilterPill
                      key={m}
                      active={filters.muscle.includes(m)}
                      onClick={() => handleFilterChange({ ...filters, muscle: toggleValue(filters.muscle, m) })}
                    >
                      {MUSCLE_LABELS[m]}
                    </FilterPill>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <RailButton
                  icon={Dumbbell}
                  label="Equipment"
                  active={filters.equipment.length > 0}
                  badge={filters.equipment.length}
                />
              </PopoverTrigger>
              <PopoverContent side="right" align="start" className="w-72">
                <p className="mb-2.5 text-sm font-semibold text-foreground">Equipment</p>
                <div className="flex flex-wrap gap-2">
                  {ALL_EQUIPMENT.map((e) => (
                    <FilterPill
                      key={e}
                      active={filters.equipment.includes(e)}
                      onClick={() => handleFilterChange({ ...filters, equipment: toggleValue(filters.equipment, e) })}
                    >
                      {EQUIPMENT_LABELS[e]}
                    </FilterPill>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            {sortMenu}

            <Popover>
              <PopoverTrigger asChild>
                <RailButton
                  icon={BarChart3}
                  label="Difficulty"
                  active={filters.difficulty.length > 0}
                  badge={filters.difficulty.length}
                />
              </PopoverTrigger>
              <PopoverContent side="right" align="start" className="w-56">
                <p className="mb-2.5 text-sm font-semibold text-foreground">Difficulty</p>
                <div className="flex flex-wrap gap-2">
                  {ALL_DIFFICULTIES.map((d) => (
                    <FilterPill
                      key={d}
                      active={filters.difficulty.includes(d)}
                      onClick={() => handleFilterChange({ ...filters, difficulty: toggleValue(filters.difficulty, d) })}
                    >
                      {DIFFICULTY_LABELS[d]}
                    </FilterPill>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <SlidersHorizontal className="size-4 text-primary" aria-hidden />
                Filters
              </h2>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse filters"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <PanelLeftClose className="size-4" aria-hidden />
              </button>
            </div>
            <FilterFields
              state={filters}
              onChange={handleFilterChange}
              showEquipmentOwnedToggle={showEquipmentOwnedToggle}
            />
          </div>
        )}
      </aside>

        <div style={{ "--exercise-cols": collapsed ? 4 : 3 } as React.CSSProperties}>{children}</div>
      </div>

      {/* Mobile/tablet drawer - covers everything below the lg: sidebar breakpoint */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="bottom" className="lg:hidden">
          <SheetHeader className="flex-row items-center justify-between">
            <SheetTitle>Filters</SheetTitle>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-medium text-primary underline-offset-2 hover:underline"
              >
                Clear all
              </button>
            )}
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
