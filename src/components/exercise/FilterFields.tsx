"use client";

import * as React from "react";
import { useRef, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import {
  ALL_MUSCLE_GROUPS,
  ALL_EQUIPMENT,
  ALL_MOVEMENT_PATTERNS,
  ALL_DIFFICULTIES,
  ALL_SPLITS,
  MUSCLE_LABELS,
  EQUIPMENT_LABELS,
  MOVEMENT_PATTERN_LABELS,
  DIFFICULTY_LABELS,
  SPLIT_LABELS,
} from "@/lib/exercises/taxonomy";
import type { Difficulty, Equipment, ExerciseCategory, MovementPattern, MuscleGroup, SplitCategory } from "@prisma/client";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { SearchBar } from "@/components/ui/search-bar";
import { cn } from "@/lib/utils";

export interface FilterState {
  muscle: MuscleGroup[];
  equipment: Equipment[];
  split?: SplitCategory;
  category?: ExerciseCategory;
  pattern: MovementPattern[];
  difficulty: Difficulty[];
  equipmentOwnedOnly: boolean;
}

interface FilterFieldsProps {
  state: FilterState;
  onChange: (next: FilterState) => void;
  showEquipmentOwnedToggle: boolean;
}

// ALL_DIFFICULTIES is assumed ordered Beginner -> Advanced; the range slider below walks it by
// index, so if that ordering ever changes, the slider's min/max mapping needs to move with it.
const DIFFICULTY_ORDER = ALL_DIFFICULTIES;

export function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

// A borderless multi-select pill: state is carried by fill color (muted when off, solid
// primary when on), not an outline. Used for Muscle, Equipment and Movement pattern - anywhere
// more than one value can be active at once.
export function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors active:scale-95",
        active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground"
      )}
    >
      {active && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
      {children}
    </button>
  );
}

// Non-collapsible header, used above Category and Difficulty - both are a single compact
// control, so there's nothing worth hiding.
function SectionLabel({ children, onClear }: { children: React.ReactNode; onClear?: () => void }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{children}</span>
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-primary underline-offset-2 hover:underline"
        >
          Clear
        </button>
      )}
    </div>
  );
}

// Collapsible header + content, used for Muscle, Equipment and Movement pattern - the three
// facets long enough that hiding them until wanted actually shortens the panel. The whole
// label acts as the disclosure button (chevron rotates on open); Clear stays a separate
// sibling button rather than living inside that button, so clicking it never also toggles the
// section. `forceOpen` lets an active search keep a matching section expanded regardless of
// its manual collapsed/expanded state.
function CollapsibleSection({
  title,
  open,
  forceOpen,
  onToggle,
  onClear,
  children,
}: {
  title: React.ReactNode;
  open: boolean;
  forceOpen?: boolean;
  onToggle: () => void;
  onClear?: () => void;
  children: React.ReactNode;
}) {
  const expanded = forceOpen || open;
  return (
    <section>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="flex items-center gap-1.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronRight className={cn("size-3.5 shrink-0 transition-transform", expanded && "rotate-90")} aria-hidden />
          {title}
        </button>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-primary underline-offset-2 hover:underline"
          >
            Clear
          </button>
        )}
      </div>
      {expanded && <div className="flex flex-wrap gap-2 py-2 pl-5">{children}</div>}
    </section>
  );
}

function matches(label: string, query: string): boolean {
  return label.toLowerCase().includes(query.trim().toLowerCase());
}

export function FilterFields({ state, onChange, showEquipmentOwnedToggle }: FilterFieldsProps) {
  const [query, setQuery] = useState("");
  const [openMuscle, setOpenMuscle] = useState(true);
  const [openEquipment, setOpenEquipment] = useState(false);
  const [openPattern, setOpenPattern] = useState(false);
  const categoryRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const isSearching = query.trim().length > 0;

  const splits = ALL_SPLITS.filter((s) => matches(SPLIT_LABELS[s], query));
  const muscles = ALL_MUSCLE_GROUPS.filter((m) => matches(MUSCLE_LABELS[m], query));
  const equipment = ALL_EQUIPMENT.filter((e) => matches(EQUIPMENT_LABELS[e], query));
  const patterns = ALL_MOVEMENT_PATTERNS.filter((p) => matches(MOVEMENT_PATTERN_LABELS[p], query));
  const difficulties = ALL_DIFFICULTIES.filter((d) => matches(DIFFICULTY_LABELS[d], query));
  const noMatches =
    isSearching &&
    splits.length === 0 &&
    muscles.length === 0 &&
    equipment.length === 0 &&
    patterns.length === 0 &&
    difficulties.length === 0;

  // Roving-tabindex arrow navigation for the Category segmented control: arrow keys both move
  // focus and select, matching native <input type="radio"> behavior.
  const handleCategoryKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const currentIndex = splits.findIndex((s) => s === state.split);
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    const startIndex = currentIndex === -1 ? 0 : currentIndex;
    const nextIndex = (startIndex + delta + splits.length) % splits.length;
    const next = splits[nextIndex];
    onChange({ ...state, split: next });
    requestAnimationFrame(() => categoryRefs.current[nextIndex]?.focus());
  };

  // Difficulty is ordinal (Beginner -> Advanced), so a two-thumb range slider maps onto it more
  // naturally than a wall of pills. This does narrow the semantics from "any subset" to "a
  // contiguous range" - Beginner + Advanced without Intermediate isn't expressible anymore, in
  // exchange for a control that actually looks like what it does.
  const selectedIdx = state.difficulty.length
    ? state.difficulty.map((d) => DIFFICULTY_ORDER.indexOf(d)).filter((i) => i >= 0)
    : [0, DIFFICULTY_ORDER.length - 1];
  const minIdx = Math.min(...selectedIdx);
  const maxIdx = Math.max(...selectedIdx);

  const handleDifficultyRangeChange = ([min, max]: number[]) => {
    const isFullRange = min === 0 && max === DIFFICULTY_ORDER.length - 1;
    onChange({ ...state, difficulty: isFullRange ? [] : DIFFICULTY_ORDER.slice(min, max + 1) });
  };

  return (
    <div className="flex flex-col gap-5">
      <SearchBar
        size="sm"
        aria-label="Search filter categories"
        placeholder="Search categories..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onClear={() => setQuery("")}
      />

      {noMatches && <p className="px-1 text-sm text-muted-foreground">No categories match &ldquo;{query}&rdquo;.</p>}

      {splits.length > 0 && (
        <section>
          <SectionLabel onClear={state.split ? () => onChange({ ...state, split: undefined }) : undefined}>
            Category
          </SectionLabel>
          <div
            role="radiogroup"
            aria-label="Category"
            onKeyDown={handleCategoryKeyDown}
            className="flex items-center gap-0.5 rounded-lg bg-muted p-1"
          >
            {splits.map((split, i) => {
              const active = state.split === split;
              return (
                <button
                  key={split}
                  ref={(el) => {
                    categoryRefs.current[i] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active || (!state.split && i === 0) ? 0 : -1}
                  onClick={() => onChange({ ...state, split: active ? undefined : split })}
                  className={cn(
                    "flex-1 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors",
                    active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {SPLIT_LABELS[split]}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {muscles.length > 0 && (
        <CollapsibleSection
          title={<>Muscle{state.muscle.length > 0 && ` (${state.muscle.length})`}</>}
          open={openMuscle}
          forceOpen={isSearching}
          onToggle={() => setOpenMuscle((v) => !v)}
          onClear={state.muscle.length ? () => onChange({ ...state, muscle: [] }) : undefined}
        >
          {muscles.map((option) => (
            <FilterPill
              key={option}
              active={state.muscle.includes(option)}
              onClick={() => onChange({ ...state, muscle: toggleValue(state.muscle, option) })}
            >
              {MUSCLE_LABELS[option]}
            </FilterPill>
          ))}
        </CollapsibleSection>
      )}

      {equipment.length > 0 && (
        <CollapsibleSection
          title={<>Equipment{state.equipment.length > 0 && ` (${state.equipment.length})`}</>}
          open={openEquipment}
          forceOpen={isSearching}
          onToggle={() => setOpenEquipment((v) => !v)}
          onClear={state.equipment.length ? () => onChange({ ...state, equipment: [] }) : undefined}
        >
          {equipment.map((option) => (
            <FilterPill
              key={option}
              active={state.equipment.includes(option)}
              onClick={() => onChange({ ...state, equipment: toggleValue(state.equipment, option) })}
            >
              {EQUIPMENT_LABELS[option]}
            </FilterPill>
          ))}
          {showEquipmentOwnedToggle && !isSearching && (
            <div className="mt-1.5 flex w-full items-center justify-between gap-3 border-t border-border/40 pt-3.5">
              <Label htmlFor="owned-equipment-only" className="text-sm font-normal text-foreground">
                Only show exercises I can do with my equipment
              </Label>
              <Switch
                id="owned-equipment-only"
                checked={state.equipmentOwnedOnly}
                onCheckedChange={(checked) => onChange({ ...state, equipmentOwnedOnly: checked })}
              />
            </div>
          )}
        </CollapsibleSection>
      )}

      {patterns.length > 0 && (
        <CollapsibleSection
          title={<>Movement pattern{state.pattern.length > 0 && ` (${state.pattern.length})`}</>}
          open={openPattern}
          forceOpen={isSearching}
          onToggle={() => setOpenPattern((v) => !v)}
          onClear={state.pattern.length ? () => onChange({ ...state, pattern: [] }) : undefined}
        >
          {patterns.map((option) => (
            <FilterPill
              key={option}
              active={state.pattern.includes(option)}
              onClick={() => onChange({ ...state, pattern: toggleValue(state.pattern, option) })}
            >
              {MOVEMENT_PATTERN_LABELS[option]}
            </FilterPill>
          ))}
        </CollapsibleSection>
      )}

      {difficulties.length > 0 && (
        <section>
          <SectionLabel onClear={state.difficulty.length ? () => onChange({ ...state, difficulty: [] }) : undefined}>
            Difficulty
          </SectionLabel>
          <div className="px-1">
            <Slider
              min={0}
              max={DIFFICULTY_ORDER.length - 1}
              step={1}
              value={[minIdx, maxIdx]}
              onValueChange={handleDifficultyRangeChange}
              aria-label="Difficulty range"
              minStepsBetweenThumbs={0}
            />
            <div className="mt-2.5 flex justify-between">
              {DIFFICULTY_ORDER.map((d, i) => (
                <span
                  key={d}
                  className={cn(
                    "text-xs font-medium transition-colors",
                    i >= minIdx && i <= maxIdx ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  {DIFFICULTY_LABELS[d]}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export const EMPTY_FILTER_STATE: FilterState = {
  muscle: [],
  equipment: [],
  split: undefined,
  category: undefined,
  pattern: [],
  difficulty: [],
  equipmentOwnedOnly: false,
};