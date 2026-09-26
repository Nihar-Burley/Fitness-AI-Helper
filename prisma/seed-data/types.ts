import type {
  Difficulty,
  Equipment,
  ExerciseCategory,
  MovementPattern,
  MuscleGroup,
  SplitCategory,
} from "@prisma/client";

export interface ExerciseSeed {
  name: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles?: MuscleGroup[];
  splitCategory: SplitCategory;
  /** Catalog section; Strength when omitted. */
  category?: ExerciseCategory;
  movementPattern: MovementPattern;
  equipment: Equipment[];
  difficulty: Difficulty;
  quickCue: string;
  description: string;

  /** "Why this exercise?" content - omitted exercises fall back to a generic pattern-based blurb. */
  bestFor?: string;
  whyUseIt?: string[];
  programmingContext?: string;

  /** Overrides for the generated setup/execution/breathing/mistakes/safety content. */
  setupSteps?: string[];
  executionSteps?: string[];
  breathing?: string;
  commonMistakes?: string[];
  safetyNotes?: string[];

  /** Curated substitution targets, matched by exact exercise name at seed time. */
  substitutes?: string[];
}
