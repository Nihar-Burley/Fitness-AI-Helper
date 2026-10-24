import { describe, it, expect } from "vitest";
import { computeFacetCounts, type FacetRow } from "./facets";

const row = (over: Partial<FacetRow>): FacetRow => ({
  primaryMuscle: "CHEST",
  secondaryMuscles: [],
  equipment: ["BARBELL"],
  splitCategory: "PUSH",
  category: "STRENGTH",
  movementPattern: "HORIZONTAL_PUSH",
  difficulty: "INTERMEDIATE",
  ...over,
});

const NONE = { muscle: [], equipment: [], split: undefined, category: undefined, pattern: [], difficulty: [] };

const rows: FacetRow[] = [
  row({}), // barbell bench-style
  row({ equipment: ["DUMBBELL", "BENCH"], difficulty: "BEGINNER" }),
  row({ primaryMuscle: "LATS", secondaryMuscles: ["BICEPS"], splitCategory: "PULL", movementPattern: "VERTICAL_PULL", equipment: ["CABLE"] }),
  row({ primaryMuscle: "TRICEPS", secondaryMuscles: ["CHEST"], equipment: ["BODYWEIGHT"] }),
  row({ category: "MOBILITY", splitCategory: "OTHER", equipment: ["RESISTANCE_BAND"], difficulty: "BEGINNER" }),
];

describe("computeFacetCounts", () => {
  it("counts every option with no filters", () => {
    const c = computeFacetCounts(rows, NONE);
    expect(c.category).toEqual({ STRENGTH: 4, MOBILITY: 1, ALL: 5 });
    // Chest counts primary and secondary chest work, once per exercise.
    expect(c.muscle.CHEST).toBe(4);
    expect(c.muscleGroup.Chest).toBe(4);
    expect(c.muscleGroup.Back).toBe(1);
    expect(c.muscleGroup.Arms).toBe(2);
    expect(c.equipment.BENCH).toBe(1);
    expect(c.difficulty).toEqual({ INTERMEDIATE: 3, BEGINNER: 2 });
  });

  it("applies the other facets but not a facet's own selection", () => {
    const c = computeFacetCounts(rows, { ...NONE, muscle: ["CHEST"], equipment: ["BARBELL"] });
    // Equipment options are counted among chest exercises only...
    expect(c.equipment).toEqual({ BARBELL: 1, DUMBBELL: 1, BENCH: 1, BODYWEIGHT: 1, RESISTANCE_BAND: 1 });
    // ...and muscle options among barbell exercises only, ignoring the muscle selection itself.
    expect(c.muscle).toEqual({ CHEST: 1 });
    expect(c.category).toEqual({ STRENGTH: 1, ALL: 1 });
  });

  it("narrows type counts by the other filters", () => {
    const c = computeFacetCounts(rows, { ...NONE, difficulty: ["BEGINNER"] });
    expect(c.category).toEqual({ STRENGTH: 1, MOBILITY: 1, ALL: 2 });
  });
});
