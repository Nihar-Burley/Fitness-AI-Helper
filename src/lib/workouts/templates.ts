export interface TemplateExercise {
  exerciseSlug: string;
  targetSets?: number;
  targetRepMin?: number;
  targetRepMax?: number;
  restSeconds?: number;
}

export interface TemplateWorkout {
  name: string;
  dayLabel?: string;
  exercises: TemplateExercise[];
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  description: string;
  workouts: TemplateWorkout[];
}

const beginnerDefaults = { targetSets: 3, targetRepMin: 10, targetRepMax: 12, restSeconds: 90 };
const compoundDefaults = { targetSets: 4, targetRepMin: 6, targetRepMax: 10, restSeconds: 120 };
const accessoryDefaults = { targetSets: 3, targetRepMin: 10, targetRepMax: 15, restSeconds: 75 };

export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  {
    id: "beginner-full-body",
    name: "Beginner Full Body",
    description: "A simple, low-fatigue full-body session covering every major muscle group. Great starting point.",
    workouts: [
      {
        name: "Full Body",
        exercises: [
          { exerciseSlug: "goblet-squat", ...beginnerDefaults },
          { exerciseSlug: "dumbbell-bench-press", ...beginnerDefaults },
          { exerciseSlug: "lat-pulldown", ...beginnerDefaults },
          { exerciseSlug: "seated-dumbbell-shoulder-press", ...beginnerDefaults },
          { exerciseSlug: "dumbbell-romanian-deadlift", ...beginnerDefaults },
          { exerciseSlug: "plank", targetSets: 3, targetRepMin: 30, targetRepMax: 45, restSeconds: 45 },
        ],
      },
    ],
  },
  {
    id: "3-day-full-body",
    name: "3-Day Full Body",
    description: "Three full-body sessions per week, rotating exercise variations for balanced development.",
    workouts: [
      {
        name: "Full Body A",
        dayLabel: "Day 1",
        exercises: [
          { exerciseSlug: "barbell-back-squat", ...compoundDefaults },
          { exerciseSlug: "barbell-bench-press", ...compoundDefaults },
          { exerciseSlug: "seated-cable-row", ...accessoryDefaults },
          { exerciseSlug: "dumbbell-lateral-raise", ...accessoryDefaults },
          { exerciseSlug: "plank", targetSets: 3, targetRepMin: 30, targetRepMax: 45, restSeconds: 45 },
        ],
      },
      {
        name: "Full Body B",
        dayLabel: "Day 2",
        exercises: [
          { exerciseSlug: "romanian-deadlift", ...compoundDefaults },
          { exerciseSlug: "overhead-barbell-press", ...compoundDefaults },
          { exerciseSlug: "pull-up", ...accessoryDefaults },
          { exerciseSlug: "leg-extension", ...accessoryDefaults },
          { exerciseSlug: "hanging-leg-raise", ...accessoryDefaults },
        ],
      },
      {
        name: "Full Body C",
        dayLabel: "Day 3",
        exercises: [
          { exerciseSlug: "leg-press", ...compoundDefaults },
          { exerciseSlug: "incline-dumbbell-press", ...accessoryDefaults },
          { exerciseSlug: "barbell-bent-over-row", ...compoundDefaults },
          { exerciseSlug: "barbell-curl", ...accessoryDefaults },
          { exerciseSlug: "triceps-pushdown", ...accessoryDefaults },
        ],
      },
    ],
  },
  {
    id: "4-day-upper-lower",
    name: "4-Day Upper/Lower",
    description: "Alternating upper- and lower-body days, twice each per week, for a strength and size focus.",
    workouts: [
      {
        name: "Upper A",
        dayLabel: "Day 1",
        exercises: [
          { exerciseSlug: "barbell-bench-press", ...compoundDefaults },
          { exerciseSlug: "barbell-bent-over-row", ...compoundDefaults },
          { exerciseSlug: "overhead-barbell-press", ...accessoryDefaults },
          { exerciseSlug: "hammer-curl", ...accessoryDefaults },
          { exerciseSlug: "triceps-pushdown", ...accessoryDefaults },
        ],
      },
      {
        name: "Lower A",
        dayLabel: "Day 2",
        exercises: [
          { exerciseSlug: "barbell-back-squat", ...compoundDefaults },
          { exerciseSlug: "seated-leg-curl", ...accessoryDefaults },
          { exerciseSlug: "leg-press", ...accessoryDefaults },
          { exerciseSlug: "standing-calf-raise", ...accessoryDefaults },
          { exerciseSlug: "hanging-leg-raise", ...accessoryDefaults },
        ],
      },
      {
        name: "Upper B",
        dayLabel: "Day 3",
        exercises: [
          { exerciseSlug: "incline-dumbbell-press", ...compoundDefaults },
          { exerciseSlug: "lat-pulldown", ...compoundDefaults },
          { exerciseSlug: "dumbbell-lateral-raise", ...accessoryDefaults },
          { exerciseSlug: "barbell-curl", ...accessoryDefaults },
          { exerciseSlug: "close-grip-bench-press", ...accessoryDefaults },
        ],
      },
      {
        name: "Lower B",
        dayLabel: "Day 4",
        exercises: [
          { exerciseSlug: "romanian-deadlift", ...compoundDefaults },
          { exerciseSlug: "walking-lunge", ...accessoryDefaults },
          { exerciseSlug: "leg-extension", ...accessoryDefaults },
          { exerciseSlug: "standing-calf-raise", ...accessoryDefaults },
          { exerciseSlug: "plank", targetSets: 3, targetRepMin: 30, targetRepMax: 45, restSeconds: 45 },
        ],
      },
    ],
  },
  {
    id: "5-day-routine",
    name: "5-Day Routine",
    description: "A classic body-part split: one focused muscle group per day, five days a week.",
    workouts: [
      {
        name: "Chest",
        dayLabel: "Day 1",
        exercises: [
          { exerciseSlug: "barbell-bench-press", ...compoundDefaults },
          { exerciseSlug: "incline-dumbbell-press", ...accessoryDefaults },
          { exerciseSlug: "cable-fly", ...accessoryDefaults },
        ],
      },
      {
        name: "Back",
        dayLabel: "Day 2",
        exercises: [
          { exerciseSlug: "pull-up", ...compoundDefaults },
          { exerciseSlug: "barbell-bent-over-row", ...compoundDefaults },
          { exerciseSlug: "seated-cable-row", ...accessoryDefaults },
        ],
      },
      {
        name: "Legs",
        dayLabel: "Day 3",
        exercises: [
          { exerciseSlug: "barbell-back-squat", ...compoundDefaults },
          { exerciseSlug: "romanian-deadlift", ...compoundDefaults },
          { exerciseSlug: "leg-extension", ...accessoryDefaults },
          { exerciseSlug: "standing-calf-raise", ...accessoryDefaults },
        ],
      },
      {
        name: "Shoulders",
        dayLabel: "Day 4",
        exercises: [
          { exerciseSlug: "overhead-barbell-press", ...compoundDefaults },
          { exerciseSlug: "dumbbell-lateral-raise", ...accessoryDefaults },
          { exerciseSlug: "cable-face-pull", ...accessoryDefaults },
          { exerciseSlug: "barbell-shrug", ...accessoryDefaults },
        ],
      },
      {
        name: "Arms",
        dayLabel: "Day 5",
        exercises: [
          { exerciseSlug: "barbell-curl", ...accessoryDefaults },
          { exerciseSlug: "close-grip-bench-press", ...compoundDefaults },
          { exerciseSlug: "hammer-curl", ...accessoryDefaults },
          { exerciseSlug: "triceps-pushdown", ...accessoryDefaults },
        ],
      },
    ],
  },
  {
    id: "6-day-ppl",
    name: "6-Day Push/Pull/Legs",
    description: "Push, Pull, and Legs, repeated twice per week, for a higher-frequency intermediate/advanced program.",
    workouts: [
      {
        name: "Push A",
        dayLabel: "Day 1",
        exercises: [
          { exerciseSlug: "barbell-bench-press", ...compoundDefaults },
          { exerciseSlug: "overhead-barbell-press", ...accessoryDefaults },
          { exerciseSlug: "cable-fly", ...accessoryDefaults },
          { exerciseSlug: "triceps-pushdown", ...accessoryDefaults },
        ],
      },
      {
        name: "Pull A",
        dayLabel: "Day 2",
        exercises: [
          { exerciseSlug: "pull-up", ...compoundDefaults },
          { exerciseSlug: "barbell-bent-over-row", ...compoundDefaults },
          { exerciseSlug: "barbell-curl", ...accessoryDefaults },
          { exerciseSlug: "cable-face-pull", ...accessoryDefaults },
        ],
      },
      {
        name: "Legs A",
        dayLabel: "Day 3",
        exercises: [
          { exerciseSlug: "barbell-back-squat", ...compoundDefaults },
          { exerciseSlug: "seated-leg-curl", ...accessoryDefaults },
          { exerciseSlug: "standing-calf-raise", ...accessoryDefaults },
        ],
      },
      {
        name: "Push B",
        dayLabel: "Day 4",
        exercises: [
          { exerciseSlug: "incline-dumbbell-press", ...compoundDefaults },
          { exerciseSlug: "machine-chest-press", ...accessoryDefaults },
          { exerciseSlug: "dumbbell-lateral-raise", ...accessoryDefaults },
          { exerciseSlug: "close-grip-bench-press", ...accessoryDefaults },
        ],
      },
      {
        name: "Pull B",
        dayLabel: "Day 5",
        exercises: [
          { exerciseSlug: "lat-pulldown", ...compoundDefaults },
          { exerciseSlug: "seated-cable-row", ...compoundDefaults },
          { exerciseSlug: "hammer-curl", ...accessoryDefaults },
          { exerciseSlug: "barbell-shrug", ...accessoryDefaults },
        ],
      },
      {
        name: "Legs B",
        dayLabel: "Day 6",
        exercises: [
          { exerciseSlug: "romanian-deadlift", ...compoundDefaults },
          { exerciseSlug: "leg-press", ...compoundDefaults },
          { exerciseSlug: "leg-extension", ...accessoryDefaults },
          { exerciseSlug: "standing-calf-raise", ...accessoryDefaults },
        ],
      },
    ],
  },
];

/** Whether a workout was built by the user or applied from a preset program (Workout.sourceTemplateId). */
export function workoutOrigin(
  sourceTemplateId: string | null
): { kind: "custom" } | { kind: "template"; templateName: string } {
  if (!sourceTemplateId) return { kind: "custom" };
  const template = WORKOUT_TEMPLATES.find((t) => t.id === sourceTemplateId);
  // A program since removed from the catalog is still a template workout - just without its name.
  return { kind: "template", templateName: template?.name ?? "Preset program" };
}
