import type { Equipment, MovementPattern } from "@prisma/client";
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  MoveVertical,
  MoveHorizontal,
  MoveDiagonal2,
  RotateCw,
  Anchor,
  Dumbbell,
  Weight,
  Cable,
  Settings2,
  PersonStanding,
  Waves,
  RectangleHorizontal,
  StretchHorizontal,
  HeartPulse,
  type LucideIcon,
} from "lucide-react";

export interface MovementDiagramConfig {
  icon: LucideIcon;
  verb: string;
}

export const MOVEMENT_DIAGRAM: Record<MovementPattern, MovementDiagramConfig> = {
  HORIZONTAL_PUSH: { icon: ArrowRight, verb: "Push away" },
  VERTICAL_PUSH: { icon: ArrowUp, verb: "Press up" },
  HORIZONTAL_PULL: { icon: ArrowLeft, verb: "Pull in" },
  VERTICAL_PULL: { icon: MoveVertical, verb: "Pull" },
  SQUAT: { icon: ArrowDown, verb: "Squat down" },
  HIP_HINGE: { icon: MoveDiagonal2, verb: "Hinge back" },
  CARRY: { icon: MoveHorizontal, verb: "Carry forward" },
  ISOLATION: { icon: RotateCw, verb: "Isolate & curl" },
  CORE: { icon: Anchor, verb: "Brace & hold" },
  MOBILITY: { icon: StretchHorizontal, verb: "Ease into the stretch" },
  CARDIO: { icon: HeartPulse, verb: "Keep a steady pace" },
};

/** A plain-English one-liner per movement pattern - the icon+verb pairing above is decorative,
 * this is what actually explains the movement to someone who doesn't already know what
 * "Horizontal Push" means. */
export const MOVEMENT_PATTERN_DESCRIPTIONS: Record<MovementPattern, string> = {
  HORIZONTAL_PUSH: "Push the weight away from your chest, out in front of you.",
  VERTICAL_PUSH: "Press the weight straight up overhead.",
  HORIZONTAL_PULL: "Pull the weight in toward your torso, elbows driving back.",
  VERTICAL_PULL: "Pull the weight down (or yourself up) along a vertical path.",
  SQUAT: "Bend at the knees and hips to lower down, then drive back up to standing.",
  HIP_HINGE: "Push your hips back with a flat back, then drive them forward to stand tall.",
  CARRY: "Hold the weight and walk, keeping your torso braced and upright.",
  ISOLATION: "Move a single joint through its range while the rest of your body stays still.",
  CORE: "Brace your core and resist or control movement through your midsection.",
  MOBILITY: "Move into a comfortable stretch and hold it, breathing slowly, without forcing the range.",
  CARDIO: "Work continuously at a sustainable effort to train your heart and lungs.",
};

export const EQUIPMENT_ICON: Record<Equipment, LucideIcon> = {
  BARBELL: Weight,
  DUMBBELL: Dumbbell,
  CABLE: Cable,
  MACHINE: Settings2,
  SMITH_MACHINE: Settings2,
  BODYWEIGHT: PersonStanding,
  RESISTANCE_BAND: Waves,
  BENCH: RectangleHorizontal,
  KETTLEBELL: Weight,
  EZ_BAR: Weight,
  TRAP_BAR: Weight,
  SUSPENSION_TRAINER: Cable,
  OTHER: Dumbbell,
};
