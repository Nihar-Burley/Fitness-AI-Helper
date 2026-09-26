import { describe, it, expect } from "vitest";
import { estimateOneRepMax, calculateVolume, bestSet, checkPersonalRecord } from "./calculations";

describe("estimateOneRepMax", () => {
  it("returns the weight directly for a single rep", () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
  });

  it("applies the Epley formula for multiple reps", () => {
    expect(estimateOneRepMax(100, 10)).toBeCloseTo(100 * (1 + 10 / 30), 5);
  });

  it("returns 0 for non-positive weight or reps", () => {
    expect(estimateOneRepMax(0, 10)).toBe(0);
    expect(estimateOneRepMax(100, 0)).toBe(0);
  });
});

describe("calculateVolume", () => {
  it("sums weight times reps across sets", () => {
    const volume = calculateVolume([
      { weight: 100, reps: 10 },
      { weight: 100, reps: 8 },
    ]);
    expect(volume).toBe(1800);
  });

  it("returns 0 for an empty set list", () => {
    expect(calculateVolume([])).toBe(0);
  });
});

describe("bestSet", () => {
  it("picks the set with the highest estimated 1RM", () => {
    const best = bestSet([
      { weight: 100, reps: 5 },
      { weight: 90, reps: 12 },
    ]);
    expect(best).toEqual({ weight: 90, reps: 12 });
  });

  it("returns null for an empty list", () => {
    expect(bestSet([])).toBeNull();
  });
});

describe("checkPersonalRecord", () => {
  it("flags a new PR when there is no previous best", () => {
    const result = checkPersonalRecord({ weight: 100, reps: 5 }, null);
    expect(result.isNewPr).toBe(true);
  });

  it("flags a new PR when estimated 1RM beats the previous best", () => {
    const result = checkPersonalRecord({ weight: 105, reps: 5 }, { weight: 100, reps: 5 });
    expect(result.isNewPr).toBe(true);
  });

  it("does not flag a PR when performance is equal or worse", () => {
    const result = checkPersonalRecord({ weight: 100, reps: 5 }, { weight: 100, reps: 5 });
    expect(result.isNewPr).toBe(false);
  });

  it("does not flag a PR for a lighter, lower-rep set", () => {
    const result = checkPersonalRecord({ weight: 80, reps: 5 }, { weight: 100, reps: 8 });
    expect(result.isNewPr).toBe(false);
  });
});

describe("checkPersonalRecord by tracking type", () => {
  it("gives bodyweight exercises PRs on reps (previously impossible at 0 kg)", () => {
    expect(checkPersonalRecord({ weight: 0, reps: 12 }, { weight: 0, reps: 10 }, "BODYWEIGHT_REPS").isNewPr).toBe(true);
    expect(checkPersonalRecord({ weight: 0, reps: 10 }, { weight: 0, reps: 10 }, "BODYWEIGHT_REPS").isNewPr).toBe(false);
    expect(checkPersonalRecord({ weight: 0, reps: 8 }, null, "BODYWEIGHT_REPS").isNewPr).toBe(true);
  });

  it("gives holds PRs on time", () => {
    const prev = { weight: 0, reps: 0, durationSeconds: 60 };
    expect(checkPersonalRecord({ weight: 0, reps: 0, durationSeconds: 75 }, prev, "DURATION").isNewPr).toBe(true);
    expect(checkPersonalRecord({ weight: 0, reps: 0, durationSeconds: 50 }, prev, "DURATION").isNewPr).toBe(false);
  });

  it("rewards less assistance, never more", () => {
    const prev = { weight: 30, reps: 8 };
    expect(checkPersonalRecord({ weight: 20, reps: 8 }, prev, "ASSISTED_BODYWEIGHT").isNewPr).toBe(true);
    expect(checkPersonalRecord({ weight: 40, reps: 8 }, prev, "ASSISTED_BODYWEIGHT").isNewPr).toBe(false);
  });

  it("reports no estimated 1RM for non weight-and-reps types", () => {
    expect(checkPersonalRecord({ weight: 10, reps: 8 }, null, "BODYWEIGHT_REPS").estimated1RM).toBe(0);
  });

  it("never records an empty set", () => {
    expect(checkPersonalRecord({ weight: 0, reps: 0, durationSeconds: 0 }, null, "DURATION").isNewPr).toBe(false);
  });
});
