import type { MuscleGroup } from "@prisma/client";

export interface RegionShape {
  muscle: MuscleGroup;
  /** SVG path data in a shared 200x400 viewBox. */
  d: string;
}

/** Neutral body outline shapes shared by both views, drawn beneath the muscle regions. */
export const SILHOUETTE_PATHS: string[] = [
  // head
  "M100 10 a18 20 0 1 0 0.1 0 Z",
  // neck
  "M92 44 h16 v14 h-16 Z",
  // torso
  "M62 58 q38 -14 76 0 l6 108 q-44 16 -88 0 Z",
  // left upper arm
  "M40 60 q-10 4 -10 16 l0 56 q10 6 20 0 l0 -64 q0 -8 -10 -8 Z",
  // right upper arm
  "M160 60 q10 4 10 16 l0 56 q-10 6 -20 0 l0 -64 q0 -8 10 -8 Z",
  // left forearm
  "M32 128 h20 v58 q-10 6 -20 0 Z",
  // right forearm
  "M148 128 h20 v58 q-10 6 -20 0 Z",
  // hips
  "M66 162 h68 v30 h-68 Z",
  // left thigh
  "M66 188 h32 v92 h-32 Z",
  // right thigh
  "M102 188 h32 v92 h-32 Z",
  // left shin
  "M68 278 h26 v76 h-26 Z",
  // right shin
  "M106 278 h26 v76 h-26 Z",
];

export const FRONT_REGIONS: RegionShape[] = [
  { muscle: "FRONT_DELTS", d: "M38 58 a13 15 0 1 0 0.1 0 Z" },
  { muscle: "FRONT_DELTS", d: "M162 58 a13 15 0 1 0 0.1 0 Z" },
  { muscle: "SIDE_DELTS", d: "M32 62 q-8 4 -8 14 q0 10 8 12 l4 -2 l0 -22 Z" },
  { muscle: "SIDE_DELTS", d: "M168 62 q8 4 8 14 q0 10 -8 12 l-4 -2 l0 -22 Z" },
  { muscle: "CHEST", d: "M70 62 q30 -12 60 0 l-4 34 q-26 12 -52 0 Z" },
  { muscle: "BICEPS", d: "M35 84 q-4 3 -4 10 l0 36 q4 4 10 4 l0 -46 q0 -4 -6 -4 Z" },
  { muscle: "BICEPS", d: "M165 84 q4 3 4 10 l0 36 q-4 4 -10 4 l0 -46 q0 -4 6 -4 Z" },
  { muscle: "FOREARMS", d: "M33 130 h18 v50 q-9 5 -18 0 Z" },
  { muscle: "FOREARMS", d: "M149 130 h18 v50 q-9 5 -18 0 Z" },
  { muscle: "ABS_CORE", d: "M80 100 h40 v66 q-20 8 -40 0 Z" },
  { muscle: "QUADS", d: "M67 190 h30 v86 q-15 6 -30 0 Z" },
  { muscle: "QUADS", d: "M103 190 h30 v86 q-15 6 -30 0 Z" },
  { muscle: "CALVES", d: "M69 280 h22 v70 q-11 5 -22 0 Z" },
  { muscle: "CALVES", d: "M109 280 h22 v70 q-11 5 -22 0 Z" },
];

export const BACK_REGIONS: RegionShape[] = [
  { muscle: "TRAPS", d: "M100 46 l-24 26 l24 24 l24 -24 Z" },
  { muscle: "REAR_DELTS", d: "M38 58 a13 15 0 1 0 0.1 0 Z" },
  { muscle: "REAR_DELTS", d: "M162 58 a13 15 0 1 0 0.1 0 Z" },
  { muscle: "SIDE_DELTS", d: "M32 62 q-8 4 -8 14 q0 10 8 12 l4 -2 l0 -22 Z" },
  { muscle: "SIDE_DELTS", d: "M168 62 q8 4 8 14 q0 10 -8 12 l-4 -2 l0 -22 Z" },
  { muscle: "UPPER_BACK", d: "M82 72 h36 v38 q-18 8 -36 0 Z" },
  { muscle: "LATS", d: "M66 92 q-4 30 4 56 l18 -6 q-6 -26 -2 -50 Z" },
  { muscle: "LATS", d: "M134 92 q4 30 -4 56 l-18 -6 q6 -26 2 -50 Z" },
  { muscle: "TRICEPS", d: "M35 84 q-4 3 -4 10 l0 36 q4 4 10 4 l0 -46 q0 -4 -6 -4 Z" },
  { muscle: "TRICEPS", d: "M165 84 q4 3 4 10 l0 36 q-4 4 -10 4 l0 -46 q0 -4 6 -4 Z" },
  { muscle: "GLUTES", d: "M68 164 h64 v26 q-32 14 -64 0 Z" },
  { muscle: "HAMSTRINGS", d: "M67 192 h30 v84 q-15 6 -30 0 Z" },
  { muscle: "HAMSTRINGS", d: "M103 192 h30 v84 q-15 6 -30 0 Z" },
  { muscle: "CALVES", d: "M69 280 h22 v70 q-11 5 -22 0 Z" },
  { muscle: "CALVES", d: "M109 280 h22 v70 q-11 5 -22 0 Z" },
];
