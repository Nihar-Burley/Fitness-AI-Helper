import type {
  Difficulty,
  Equipment,
  ExerciseCategory,
  MovementPattern,
  MuscleGroup,
  SplitCategory,
} from "@prisma/client";

/** Top-level catalog sections. Push/Pull/Legs (SPLIT_LABELS) only subdivides Strength. */
export const CATEGORY_LABELS: Record<ExerciseCategory, string> = {
  STRENGTH: "Strength",
  MOBILITY: "Mobility & Stretching",
  CARDIO: "Cardio",
};

/** Short form for badges and tight filter chips. */
export const CATEGORY_SHORT_LABELS: Record<ExerciseCategory, string> = {
  STRENGTH: "Strength",
  MOBILITY: "Mobility",
  CARDIO: "Cardio",
};

export const SPLIT_LABELS: Record<SplitCategory, string> = {
  PUSH: "Push",
  PULL: "Pull",
  LEGS: "Legs",
  OTHER: "Other",
};

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  CHEST: "Chest",
  LATS: "Lats",
  UPPER_BACK: "Upper Back",
  TRAPS: "Traps",
  FRONT_DELTS: "Front Delts",
  SIDE_DELTS: "Side Delts",
  REAR_DELTS: "Rear Delts",
  BICEPS: "Biceps",
  TRICEPS: "Triceps",
  FOREARMS: "Forearms",
  ABS_CORE: "Abs/Core",
  GLUTES: "Glutes",
  QUADS: "Quads",
  HAMSTRINGS: "Hamstrings",
  CALVES: "Calves",
};

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  BARBELL: "Barbell",
  DUMBBELL: "Dumbbell",
  CABLE: "Cable",
  MACHINE: "Machine",
  SMITH_MACHINE: "Smith Machine",
  BODYWEIGHT: "Bodyweight",
  RESISTANCE_BAND: "Resistance Band",
  BENCH: "Bench",
  KETTLEBELL: "Kettlebell",
  EZ_BAR: "EZ Bar",
  TRAP_BAR: "Trap Bar",
  SUSPENSION_TRAINER: "Suspension Trainer",
  OTHER: "Other",
};

export const MOVEMENT_PATTERN_LABELS: Record<MovementPattern, string> = {
  HORIZONTAL_PUSH: "Horizontal Push",
  VERTICAL_PUSH: "Vertical Push",
  HORIZONTAL_PULL: "Horizontal Pull",
  VERTICAL_PULL: "Vertical Pull",
  SQUAT: "Squat",
  HIP_HINGE: "Hip Hinge",
  CARRY: "Carry",
  ISOLATION: "Isolation",
  CORE: "Core",
  MOBILITY: "Mobility",
  CARDIO: "Cardio",
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

/** Traffic-light-style badge coloring for difficulty, e.g. on the exercise detail page. */
export const DIFFICULTY_BADGE_VARIANT: Record<Difficulty, "success" | "warning" | "destructive"> = {
  BEGINNER: "success",
  INTERMEDIATE: "warning",
  ADVANCED: "destructive",
};

/** Which muscle groups fall under each PPL category, for the "Quick Exercise" home shortcuts. */
export const MUSCLE_GROUPS_BY_SPLIT: Record<SplitCategory, MuscleGroup[]> = {
  PUSH: ["CHEST", "FRONT_DELTS", "SIDE_DELTS", "TRICEPS"],
  PULL: ["LATS", "UPPER_BACK", "TRAPS", "REAR_DELTS", "BICEPS", "FOREARMS"],
  LEGS: ["QUADS", "HAMSTRINGS", "GLUTES", "CALVES"],
  OTHER: ["ABS_CORE"],
};

export const QUICK_MUSCLE_CATEGORIES: { label: string; muscles: MuscleGroup[] }[] = [
  { label: "Chest", muscles: ["CHEST"] },
  { label: "Back", muscles: ["LATS", "UPPER_BACK", "TRAPS"] },
  { label: "Legs", muscles: ["QUADS", "HAMSTRINGS", "GLUTES", "CALVES"] },
  { label: "Shoulders", muscles: ["FRONT_DELTS", "SIDE_DELTS", "REAR_DELTS"] },
  { label: "Arms", muscles: ["BICEPS", "TRICEPS", "FOREARMS"] },
  { label: "Abs", muscles: ["ABS_CORE"] },
];

export const ALL_MUSCLE_GROUPS = Object.keys(MUSCLE_LABELS) as MuscleGroup[];
export const ALL_EQUIPMENT = Object.keys(EQUIPMENT_LABELS) as Equipment[];
export const ALL_MOVEMENT_PATTERNS = Object.keys(MOVEMENT_PATTERN_LABELS) as MovementPattern[];
export const ALL_DIFFICULTIES = Object.keys(DIFFICULTY_LABELS) as Difficulty[];
export const ALL_SPLITS = Object.keys(SPLIT_LABELS) as SplitCategory[];
export const ALL_CATEGORIES = Object.keys(CATEGORY_LABELS) as ExerciseCategory[];
