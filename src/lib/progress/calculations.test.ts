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
