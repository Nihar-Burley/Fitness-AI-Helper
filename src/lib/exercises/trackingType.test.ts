import { describe, expect, it } from "vitest";
import {
  amountOf,
  assignTrackingType,
  defaultPrescription,
  formatDistance,
  inputsFromMeasurement,
  bestSetOf,
  compareSets,
  formatDuration,
  formatSet,
  formatTarget,
  measurementFromInputs,
  setVolume,
  validateSetForType,
  volumeOfExercises,
} from "./trackingType";

describe("assignTrackingType", () => {
  it("uses the explicit lists for holds, carries, and assisted machines", () => {
    expect(assignTrackingType({ slug: "plank", equipment: ["BODYWEIGHT"] })).toBe("DURATION");
    expect(assignTrackingType({ slug: "farmer-s-carry", equipment: ["DUMBBELL"] })).toBe("WEIGHT_DISTANCE");
    expect(assignTrackingType({ slug: "assisted-pull-up-machine", equipment: ["MACHINE"] })).toBe("ASSISTED_BODYWEIGHT");
  });

  it("treats equipment without external load as bodyweight reps", () => {
    expect(assignTrackingType({ slug: "pull-up", equipment: ["BODYWEIGHT"] })).toBe("BODYWEIGHT_REPS");
    expect(assignTrackingType({ slug: "trx-row", equipment: ["SUSPENSION_TRAINER"] })).toBe("BODYWEIGHT_REPS");
    expect(assignTrackingType({ slug: "bench-dips", equipment: ["BODYWEIGHT", "BENCH"] })).toBe("BODYWEIGHT_REPS");
    expect(assignTrackingType({ slug: "ab-wheel-rollout", equipment: ["OTHER"] })).toBe("BODYWEIGHT_REPS");
  });

  it("times every stretch, and gives machine cardio time & distance", () => {
    expect(assignTrackingType({ slug: "banded-chest-stretch", equipment: ["RESISTANCE_BAND"], category: "MOBILITY" })).toBe("DURATION");
    expect(assignTrackingType({ slug: "treadmill-run", equipment: ["MACHINE"], category: "CARDIO" })).toBe("TIME_DISTANCE");
    expect(assignTrackingType({ slug: "jump-rope", equipment: ["OTHER"], category: "CARDIO" })).toBe("DURATION");
    expect(assignTrackingType({ slug: "sled-push", equipment: ["OTHER"], category: "CARDIO" })).toBe("WEIGHT_DISTANCE");
  });

  it("keeps loaded exercises as weight & reps, including loaded OTHER equipment", () => {
    expect(assignTrackingType({ slug: "barbell-bench-press", equipment: ["BARBELL", "BENCH"] })).toBe("WEIGHT_REPS");
    expect(assignTrackingType({ slug: "medicine-ball-slam", equipment: ["OTHER"] })).toBe("WEIGHT_REPS");
    expect(assignTrackingType({ slug: "anything", equipment: [] })).toBe("WEIGHT_REPS");
  });
});

describe("measurementFromInputs / amountOf", () => {
  it("stores the amount in the column the type uses", () => {
    expect(measurementFromInputs("DURATION", 0, 45)).toEqual({ weight: 0, reps: 0, durationSeconds: 45, distanceMeters: null });
    expect(measurementFromInputs("WEIGHT_DISTANCE", 32, 40)).toEqual({ weight: 32, reps: 0, durationSeconds: null, distanceMeters: 40 });
    expect(measurementFromInputs("BODYWEIGHT_REPS", 10, 8)).toEqual({ weight: 10, reps: 8, durationSeconds: null, distanceMeters: null });
  });

  it("reads the amount back from the right column", () => {
    expect(amountOf({ weight: 0, reps: 0, durationSeconds: 60 }, "DURATION")).toBe(60);
    expect(amountOf({ weight: 20, reps: 0, distanceMeters: 25 }, "WEIGHT_DISTANCE")).toBe(25);
    expect(amountOf({ weight: 0, reps: 12 }, "BODYWEIGHT_REPS")).toBe(12);
  });
});

describe("cardio inputs (km + minutes) vs stored columns (meters + seconds)", () => {
  it("converts both inputs to stored units", () => {
    expect(measurementFromInputs("TIME_DISTANCE", 5.2, 25)).toEqual({
      weight: 0,
      reps: 0,
      durationSeconds: 1500,
      distanceMeters: 5200,
    });
  });

  it("leaves distance empty when none was entered", () => {
    expect(measurementFromInputs("TIME_DISTANCE", 0, 20).distanceMeters).toBeNull();
  });

  it("converts stored values back to the inputs' units", () => {
    expect(inputsFromMeasurement("TIME_DISTANCE", { weight: 0, reps: 0, durationSeconds: 1500, distanceMeters: 5200 })).toEqual({
      load: 5.2,
      amount: 25,
    });
    expect(inputsFromMeasurement("WEIGHT_REPS", { weight: 60, reps: 8 })).toEqual({ load: 60, amount: 8 });
  });
});

describe("defaultPrescription", () => {
  it("starts stretches short, planks at 30-45s, and cardio as one 20-30 min block", () => {
    expect(defaultPrescription("DURATION", "MOBILITY")).toEqual({ sets: 2, min: 20, max: 30, restSeconds: 15 });
    expect(defaultPrescription("DURATION")).toEqual({ sets: 3, min: 30, max: 45, restSeconds: 45 });
    expect(defaultPrescription("TIME_DISTANCE", "CARDIO")).toEqual({ sets: 1, min: 20, max: 30, restSeconds: 0 });
  });
});

describe("validateSetForType", () => {
  it("requires the type's amount", () => {
    expect(validateSetForType({ weight: 0, reps: 10 }, "DURATION")).toMatch(/Time/);
    expect(validateSetForType({ weight: 0, reps: 0, durationSeconds: 30 }, "DURATION")).toBeNull();
  });

  it("requires a load for carries but not for bodyweight work", () => {
    expect(validateSetForType({ weight: 0, reps: 0, distanceMeters: 30 }, "WEIGHT_DISTANCE")).toMatch(/Weight/);
    expect(validateSetForType({ weight: 0, reps: 10 }, "BODYWEIGHT_REPS")).toBeNull();
  });
});

describe("formatting", () => {
  it("formats durations as seconds or m:ss", () => {
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(90)).toBe("1:30");
  });

  it("formats each type in its own terms", () => {
    expect(formatSet({ weight: 60, reps: 8 }, "WEIGHT_REPS")).toBe("60 kg × 8");
    expect(formatSet({ weight: 0, reps: 12 }, "BODYWEIGHT_REPS")).toBe("12 reps");
    expect(formatSet({ weight: 10, reps: 6 }, "BODYWEIGHT_REPS")).toBe("6 reps +10 kg");
    expect(formatSet({ weight: 20, reps: 8 }, "ASSISTED_BODYWEIGHT")).toBe("8 reps · 20 kg assist");
    expect(formatSet({ weight: 0, reps: 0, durationSeconds: 75 }, "DURATION")).toBe("1:15");
    expect(formatSet({ weight: 32, reps: 0, distanceMeters: 40 }, "WEIGHT_DISTANCE")).toBe("32 kg × 40 m");
  });

  it("formats cardio as time plus distance", () => {
    expect(formatSet({ weight: 0, reps: 0, durationSeconds: 1500, distanceMeters: 5200 }, "TIME_DISTANCE")).toBe("25:00 · 5.2 km");
    expect(formatSet({ weight: 0, reps: 0, durationSeconds: 1200, distanceMeters: null }, "TIME_DISTANCE")).toBe("20:00");
    expect(formatDistance(850)).toBe("850 m");
    expect(formatDuration(3725)).toBe("1:02:05");
    expect(formatTarget({ targetSets: 1, targetRepMin: 20, targetRepMax: 30, targetWeight: null }, "TIME_DISTANCE")).toBe(
      "1 × 20-30 min"
    );
  });

  it("shows legacy carry sets (reps, no distance) as they were recorded", () => {
    expect(formatSet({ weight: 32, reps: 10, distanceMeters: null }, "WEIGHT_DISTANCE")).toBe("32 kg × 10 reps");
  });

  it("formats targets with the type's unit", () => {
    const base = { targetSets: 3, targetRepMin: 30, targetRepMax: 45, targetWeight: null };
    expect(formatTarget(base, "DURATION")).toBe("3 × 30-45s");
    expect(formatTarget({ ...base, targetWeight: 20 }, "ASSISTED_BODYWEIGHT")).toBe("3 × 30-45 · 20kg assist");
    expect(formatTarget({ ...base, targetRepMin: 8, targetRepMax: 12, targetWeight: 60 }, "WEIGHT_REPS")).toBe("3 × 8-12 @ 60kg");
  });
});

describe("compareSets / bestSetOf", () => {
  it("ranks bodyweight sets by reps, then added weight", () => {
    expect(compareSets({ weight: 0, reps: 12 }, { weight: 10, reps: 10 }, "BODYWEIGHT_REPS")).toBeGreaterThan(0);
    expect(compareSets({ weight: 10, reps: 10 }, { weight: 0, reps: 10 }, "BODYWEIGHT_REPS")).toBeGreaterThan(0);
  });

  it("ranks assisted sets by reps, then less assistance", () => {
    expect(compareSets({ weight: 20, reps: 8 }, { weight: 30, reps: 8 }, "ASSISTED_BODYWEIGHT")).toBeGreaterThan(0);
    expect(compareSets({ weight: 30, reps: 9 }, { weight: 20, reps: 8 }, "ASSISTED_BODYWEIGHT")).toBeGreaterThan(0);
  });

  it("ranks holds by time and carries by load", () => {
    expect(compareSets({ weight: 0, reps: 0, durationSeconds: 60 }, { weight: 10, reps: 0, durationSeconds: 45 }, "DURATION")).toBeGreaterThan(0);
    expect(
      compareSets({ weight: 40, reps: 0, distanceMeters: 20 }, { weight: 32, reps: 0, distanceMeters: 60 }, "WEIGHT_DISTANCE")
    ).toBeGreaterThan(0);
  });

  it("ranks cardio by distance, then by pace", () => {
    const run = (m: number, s: number) => ({ weight: 0, reps: 0, distanceMeters: m, durationSeconds: s });
    expect(compareSets(run(5000, 1800), run(4000, 1200), "TIME_DISTANCE")).toBeGreaterThan(0);
    expect(compareSets(run(5000, 1500), run(5000, 1800), "TIME_DISTANCE")).toBeGreaterThan(0);
    // No distance logged: longer session wins.
    expect(compareSets(run(0, 1800), run(0, 1200), "TIME_DISTANCE")).toBeGreaterThan(0);
  });

  it("picks the best set of a list", () => {
    const sets = [
      { weight: 0, reps: 0, durationSeconds: 30 },
      { weight: 0, reps: 0, durationSeconds: 55 },
      { weight: 0, reps: 0, durationSeconds: 40 },
    ];
    expect(bestSetOf(sets, "DURATION")).toBe(sets[1]);
    expect(bestSetOf([], "DURATION")).toBeNull();
  });
});

describe("volume", () => {
  it("counts only real external load", () => {
    expect(setVolume({ weight: 60, reps: 10 }, "WEIGHT_REPS")).toBe(600);
    expect(setVolume({ weight: 10, reps: 8 }, "BODYWEIGHT_REPS")).toBe(80);
    expect(setVolume({ weight: 30, reps: 8 }, "ASSISTED_BODYWEIGHT")).toBe(0);
    expect(setVolume({ weight: 20, reps: 0, durationSeconds: 60 }, "DURATION")).toBe(0);
    expect(setVolume({ weight: 40, reps: 0, distanceMeters: 30 }, "WEIGHT_DISTANCE")).toBe(0);
  });

  it("sums across exercises with different types", () => {
    expect(
      volumeOfExercises([
        { trackingType: "WEIGHT_REPS", setLogs: [{ weight: 100, reps: 5 }] },
        { trackingType: "ASSISTED_BODYWEIGHT", setLogs: [{ weight: 30, reps: 8 }] },
        { trackingType: "BODYWEIGHT_REPS", setLogs: [{ weight: 0, reps: 15 }] },
      ])
    ).toBe(500);
  });
});
