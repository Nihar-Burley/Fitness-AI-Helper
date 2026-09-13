"use client";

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
import type { Difficulty, Equipment, MovementPattern, MuscleGroup, SplitCategory } from "@prisma/client";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export interface FilterState {
  muscle: MuscleGroup[];
  equipment: Equipment[];
  split?: SplitCategory;
  pattern: MovementPattern[];
  difficulty: Difficulty[];
  equipmentOwnedOnly: boolean;
}

interface FilterFieldsProps {
  state: FilterState;
  onChange: (next: FilterState) => void;
  showEquipmentOwnedToggle: boolean;
}

function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

function FilterPill({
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
        "cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition-all active:scale-95",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20"
          : "border-input bg-background text-foreground/80 hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
      )}
    >
      {children}
    </button>
  );
}

function CheckboxGroup<T extends string>({
  legend,
  options,
  labels,
  selected,
  onToggle,
}: {
  legend: string;
  options: T[];
  labels: Record<T, string>;
  selected: T[];
  onToggle: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-foreground">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <FilterPill key={option} active={selected.includes(option)} onClick={() => onToggle(option)}>
            {labels[option]}
          </FilterPill>
        ))}
      </div>
    </fieldset>
  );
}

export function FilterFields({ state, onChange, showEquipmentOwnedToggle }: FilterFieldsProps) {
  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-foreground">Category</legend>
        <div className="flex flex-wrap gap-2">
          {ALL_SPLITS.map((split) => (
            <FilterPill
              key={split}
              active={state.split === split}
              onClick={() => onChange({ ...state, split: state.split === split ? undefined : split })}
            >
              {SPLIT_LABELS[split]}
            </FilterPill>
          ))}
        </div>
      </fieldset>

      <Separator />

      <CheckboxGroup
        legend="Muscle"
        options={ALL_MUSCLE_GROUPS}
        labels={MUSCLE_LABELS}
        selected={state.muscle}
        onToggle={(v) => onChange({ ...state, muscle: toggleValue(state.muscle, v) })}
      />

      <Separator />

      <CheckboxGroup
        legend="Equipment"
        options={ALL_EQUIPMENT}
        labels={EQUIPMENT_LABELS}
        selected={state.equipment}
        onToggle={(v) => onChange({ ...state, equipment: toggleValue(state.equipment, v) })}
      />

      {showEquipmentOwnedToggle && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3.5 py-3">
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

      <Separator />

      <CheckboxGroup
        legend="Movement pattern"
        options={ALL_MOVEMENT_PATTERNS}
        labels={MOVEMENT_PATTERN_LABELS}
        selected={state.pattern}
        onToggle={(v) => onChange({ ...state, pattern: toggleValue(state.pattern, v) })}
      />

      <Separator />

      <CheckboxGroup
        legend="Difficulty"
        options={ALL_DIFFICULTIES}
        labels={DIFFICULTY_LABELS}
        selected={state.difficulty}
        onToggle={(v) => onChange({ ...state, difficulty: toggleValue(state.difficulty, v) })}
      />
    </div>
  );
}

export const EMPTY_FILTER_STATE: FilterState = {
  muscle: [],
  equipment: [],
  split: undefined,
  pattern: [],
  difficulty: [],
  equipmentOwnedOnly: false,
};
