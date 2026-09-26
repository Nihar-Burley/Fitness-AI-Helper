import type { Equipment, MovementPattern } from "@prisma/client";
import { EQUIPMENT_LABELS } from "./taxonomy";

export interface GeneratedInstructions {
  setupSteps: string[];
  executionSteps: string[];
  breathing: string;
  commonMistakes: string[];
  safetyNotes: string[];
}

interface PatternTemplate {
  setupSteps: (equipmentLabel: string) => string[];
  executionSteps: (equipmentLabel: string) => string[];
  breathing: string;
  commonMistakes: string[];
  safetyNotes: string[];
}

const PATTERN_TEMPLATES: Record<MovementPattern, PatternTemplate> = {
  HORIZONTAL_PUSH: {
    setupSteps: (eq) => [
      eq === "Bodyweight"
        ? "Set up in a straight-arm plank position with hands slightly wider than shoulder width."
        : `Set up on the bench with the ${eq.toLowerCase()} positioned directly over your chest.`,
      "Plant your feet flat on the floor and brace your core.",
      "Retract your shoulder blades and keep a stable, neutral spine.",
    ],
    executionSteps: (eq) => [
      "Lower the weight under control until it is level with your mid-chest.",
      "Keep your elbows at roughly a 45-degree angle from your torso, not flared to 90.",
      `Press the ${eq.toLowerCase()} away from your chest until your arms are extended without locking out hard.`,
    ],
    breathing: "Inhale on the way down, exhale forcefully as you press away from your chest.",
    commonMistakes: [
      "Flaring the elbows straight out to the sides, which stresses the shoulders.",
      "Bouncing the weight off the chest instead of controlling the descent.",
      "Letting the shoulder blades lose contact with the bench mid-set.",
    ],
    safetyNotes: ["Use a spotter or safety arms when working near failure with free weights."],
  },
  VERTICAL_PUSH: {
    setupSteps: (eq) => [
      `Stand or sit tall holding the ${eq.toLowerCase()} at shoulder height.`,
      "Brace your core and keep your ribcage stacked over your pelvis.",
      "Set your grip just outside shoulder width.",
    ],
    executionSteps: () => [
      "Press the weight straight overhead until your arms are fully extended.",
      "Avoid excessive lower-back arch by keeping glutes and abs engaged.",
      "Lower the weight back to shoulder height under control.",
    ],
    breathing: "Inhale as you lower the weight to your shoulders, exhale as you press overhead.",
    commonMistakes: [
      "Arching the lower back excessively to gain range of motion.",
      "Pressing the bar out in front instead of straight up.",
      "Using leg drive when the goal is strict pressing strength.",
    ],
    safetyNotes: ["Stop short of lockout if you feel shoulder impingement pain, not just fatigue."],
  },
  HORIZONTAL_PULL: {
    setupSteps: (eq) => [
      `Set up with the ${eq.toLowerCase()} at a height that allows a full stretch at the start position.`,
      "Hinge at the hips slightly and keep a flat, neutral back.",
      "Brace your core before initiating the pull.",
    ],
    executionSteps: () => [
      "Pull the weight toward your torso, leading with your elbows.",
      "Squeeze your shoulder blades together at the end of the movement.",
      "Return to the stretched position under control without rounding your back.",
    ],
    breathing: "Exhale as you pull the weight in, inhale as you return to the start.",
    commonMistakes: [
      "Using momentum or lower-back swing to move the weight.",
      "Shrugging the shoulders up instead of driving the elbows back.",
      "Cutting the range of motion short at the stretched position.",
    ],
    safetyNotes: ["Keep the spine neutral throughout - avoid rounding under load."],
  },
  VERTICAL_PULL: {
    setupSteps: (eq) => [
      `Grip the ${eq.toLowerCase()} slightly wider than shoulder width.`,
      "Set your hips and brace your core so the torso stays stable.",
      "Depress your shoulder blades before initiating the pull.",
    ],
    executionSteps: () => [
      "Pull the weight down toward your upper chest, leading with your elbows.",
      "Squeeze your lats and upper back at the bottom of the movement.",
      "Extend your arms fully under control at the top without losing shoulder tension.",
    ],
    breathing: "Exhale as you pull down, inhale as you extend back up.",
    commonMistakes: [
      "Leaning back excessively and turning the pull into a row.",
      "Using momentum to yank the weight down.",
      "Only using the arms instead of driving with the lats.",
    ],
    safetyNotes: ["Control the eccentric - do not let the weight snap your arms straight."],
  },
  SQUAT: {
    setupSteps: (eq) => [
      eq === "Bodyweight"
        ? "Stand with feet shoulder-width apart, toes slightly turned out."
        : `Set up with the ${eq.toLowerCase()} secured and your feet shoulder-width apart.`,
      "Brace your core and keep your chest tall.",
      "Unrack or lift the weight and take a controlled step back if needed.",
    ],
    executionSteps: () => [
      "Bend your hips and knees together, sitting down and back.",
      "Descend until your thighs are at least parallel to the floor, keeping knees tracking over your toes.",
      "Drive through your midfoot to stand back up to full hip and knee extension.",
    ],
    breathing: "Inhale and brace before descending, exhale as you drive up out of the bottom.",
    commonMistakes: [
      "Letting the knees cave inward during the ascent.",
      "Rounding the lower back at the bottom of the movement.",
      "Rising onto the toes instead of driving through the whole foot.",
    ],
    safetyNotes: ["Use safety bars or a spotter when squatting near your limit."],
  },
  HIP_HINGE: {
    setupSteps: (eq) => [
      `Stand with feet hip-width apart, holding the ${eq.toLowerCase()} in front of your thighs.`,
      "Keep a soft bend in the knees and a neutral spine.",
      "Brace your core before initiating the hinge.",
    ],
    executionSteps: () => [
      "Push your hips back while keeping the weight close to your legs.",
      "Lower until you feel a strong stretch in your hamstrings, keeping your back flat.",
      "Drive your hips forward to return to standing, squeezing your glutes at the top.",
    ],
    breathing: "Inhale as you hinge back, exhale as you drive your hips forward to stand.",
    commonMistakes: [
      "Rounding the lower back instead of hinging from the hips.",
      "Turning the movement into a squat by bending the knees too much.",
      "Letting the weight drift away from the body during the descent.",
    ],
    safetyNotes: ["Stop the descent once your back can no longer stay flat."],
  },
  CARRY: {
    setupSteps: (eq) => [
      `Load the ${eq.toLowerCase()} to a challenging but controllable weight.`,
      "Brace your core and set your shoulders back and down before lifting.",
      "Lift with a hip hinge, not a rounded back.",
    ],
    executionSteps: () => [
      "Walk with short, controlled steps while keeping your torso upright.",
      "Keep your grip tight and shoulders packed for the full distance or duration.",
      "Set the weight down under control at the end of the set.",
    ],
    breathing: "Breathe steadily throughout - do not hold your breath for the full carry.",
    commonMistakes: [
      "Letting the shoulders round forward or shrug up under load.",
      "Leaning to one side instead of staying tall and centered.",
      "Rushing the steps and losing control of the weight's path.",
    ],
    safetyNotes: ["Set the weight down immediately if grip or form breaks down."],
  },
  ISOLATION: {
    setupSteps: (eq) => [
      `Position yourself so the ${eq.toLowerCase()} loads the target muscle directly.`,
      "Set a stable base - feet planted or body supported as needed.",
      "Choose a weight that allows full control through the entire range of motion.",
    ],
    executionSteps: () => [
      "Move the weight through a full, controlled range of motion.",
      "Squeeze the target muscle hard at the peak of the movement.",
      "Lower the weight slowly, resisting it on the way back.",
    ],
    breathing: "Exhale during the contraction, inhale during the controlled return.",
    commonMistakes: [
      "Using momentum or body swing to move the weight.",
      "Cutting the range of motion short to lift heavier.",
      "Rushing the eccentric (lowering) portion of the lift.",
    ],
    safetyNotes: ["Isolation work is not the place to ego lift - control beats load here."],
  },
  CORE: {
    setupSteps: (eq) => [
      eq === "Bodyweight" || eq === "Other"
        ? "Get into the starting position on a mat with your spine in a neutral, braced position."
        : `Set up with the ${eq.toLowerCase()} positioned so resistance loads your core directly.`,
      "Brace your abs as if preparing for a light punch to the stomach.",
      "Keep your neck relaxed and in line with your spine.",
    ],
    executionSteps: () => [
      "Perform the movement while keeping your core braced throughout.",
      "Avoid letting your lower back arch off the floor or lose neutral position.",
      "Move with control rather than using momentum.",
    ],
    breathing: "Exhale during the effort phase, keeping the core braced rather than fully relaxing.",
    commonMistakes: [
      "Letting the lower back arch and take over from the abs.",
      "Using momentum to swing through the movement.",
      "Holding the breath instead of breathing in a controlled pattern.",
    ],
    safetyNotes: ["Stop if you feel lower-back strain rather than abdominal fatigue."],
  },
  MOBILITY: {
    setupSteps: (eq) => [
      eq === "Bodyweight"
        ? "Get into the starting position on a mat or open floor."
        : `Set up with the ${eq.toLowerCase()} so it supports the stretch.`,
      "Start in a relaxed, upright position with your spine neutral.",
    ],
    executionSteps: () => [
      "Ease slowly into the stretch until you feel mild tension, not pain.",
      "Hold the position and let the muscle relax a little further with each breath.",
      "Come out of the stretch slowly and switch sides if it is one-sided.",
    ],
    breathing: "Breathe slowly and deeply through the hold - relax further on each exhale.",
    commonMistakes: [
      "Bouncing in and out of the stretch instead of holding it.",
      "Forcing the range until it hurts.",
      "Holding the breath during the stretch.",
    ],
    safetyNotes: ["Stretch to mild tension only - sharp or pinching pain means ease off."],
  },
  CARDIO: {
    setupSteps: (eq) => [
      eq === "Machine"
        ? "Adjust the machine to your height and start at an easy setting."
        : "Clear enough space to move freely and start at an easy pace.",
      "Warm up for a few minutes before building the intensity.",
    ],
    executionSteps: () => [
      "Build to your working pace and hold it steadily.",
      "Keep your posture tall and your breathing rhythmic.",
      "Ease the pace down for the last few minutes to cool down.",
    ],
    breathing: "Breathe rhythmically - at a moderate pace you should still be able to speak in short sentences.",
    commonMistakes: [
      "Starting too fast and fading halfway through.",
      "Hunching over or leaning on the handles.",
      "Skipping the warm-up and cool-down.",
    ],
    safetyNotes: ["Stop and rest if you feel dizzy, faint, or have chest pain."],
  },
};

export function generateInstructions(
  movementPattern: MovementPattern,
  equipment: Equipment[]
): GeneratedInstructions {
  const template = PATTERN_TEMPLATES[movementPattern];
  const primaryEquipment = equipment[0] ?? "OTHER";
  const equipmentLabel = EQUIPMENT_LABELS[primaryEquipment];

  return {
    setupSteps: template.setupSteps(equipmentLabel),
    executionSteps: template.executionSteps(equipmentLabel),
    breathing: template.breathing,
    commonMistakes: template.commonMistakes,
    safetyNotes: template.safetyNotes,
  };
}
