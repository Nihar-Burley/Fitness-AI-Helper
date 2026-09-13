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
      <legend className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = selected.includes(option);
          return (
            <label
              key={option}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm transition-colors ${
                active
                  ? "border-orange-600 bg-orange-600 text-white"
                  : "border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={active}
                onChange={() => onToggle(option)}
              />
              {labels[option]}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function FilterFields({ state, onChange, showEquipmentOwnedToggle }: FilterFieldsProps) {
  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">Category</legend>
        <div className="flex flex-wrap gap-2">
          {ALL_SPLITS.map((split) => {
            const active = state.split === split;
            return (
              <button
                key={split}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...state, split: active ? undefined : split })}
                className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  active
                    ? "border-orange-600 bg-orange-600 text-white"
                    : "border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                {SPLIT_LABELS[split]}
              </button>
            );
          })}
        </div>
      </fieldset>

      <CheckboxGroup
        legend="Muscle"
        options={ALL_MUSCLE_GROUPS}
        labels={MUSCLE_LABELS}
        selected={state.muscle}
        onToggle={(v) => onChange({ ...state, muscle: toggleValue(state.muscle, v) })}
      />

      <CheckboxGroup
        legend="Equipment"
        options={ALL_EQUIPMENT}
        labels={EQUIPMENT_LABELS}
        selected={state.equipment}
        onToggle={(v) => onChange({ ...state, equipment: toggleValue(state.equipment, v) })}
      />

      {showEquipmentOwnedToggle && (
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={state.equipmentOwnedOnly}
            onChange={(e) => onChange({ ...state, equipmentOwnedOnly: e.target.checked })}
            className="size-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
          />
          Only show exercises I can do with my equipment
        </label>
      )}

      <CheckboxGroup
        legend="Movement pattern"
        options={ALL_MOVEMENT_PATTERNS}
        labels={MOVEMENT_PATTERN_LABELS}
        selected={state.pattern}
        onToggle={(v) => onChange({ ...state, pattern: toggleValue(state.pattern, v) })}
      />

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
