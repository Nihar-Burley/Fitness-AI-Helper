import { describe, it, expect } from "vitest";
import { computeProgressionSuggestion } from "./progressionSuggestion";

describe("computeProgressionSuggestion", () => {
  it("returns null when there is no history", () => {
    expect(computeProgressionSuggestion([], 8, 10)).toBeNull();
  });

  it("suggests a rep increase within the target range", () => {
    const result = computeProgressionSuggestion([{ weight: 75, reps: 9 }], 8, 10);
    expect(result).not.toBeNull();
    expect(result!.suggestedWeight).toBe(75);
    expect(result!.suggestedReps).toBe(10);
  });

  it("suggests a weight increase once every set hits the top of the rep range", () => {
    const result = computeProgressionSuggestion(
      [
        { weight: 75, reps: 10 },
        { weight: 75, reps: 10 },
        { weight: 75, reps: 10 },
      ],
      8,
      10,
      2.5
    );
    expect(result).not.toBeNull();
    expect(result!.suggestedWeight).toBe(77.5);
    expect(result!.suggestedReps).toBe(8);
  });

  it("does not suggest a weight increase if any set fell short of the top of the range", () => {
    const result = computeProgressionSuggestion(
      [
        { weight: 75, reps: 10 },
        { weight: 75, reps: 8 },
      ],
      8,
      10
    );
    expect(result).not.toBeNull();
    expect(result!.suggestedWeight).toBe(75);
    expect(result!.suggestedReps).toBe(9);
  });

  it("never fabricates a basis beyond the sets actually passed in", () => {
    const sets = [{ weight: 60, reps: 8 }];
    const result = computeProgressionSuggestion(sets, 8, 12);
    expect(result!.basis).toEqual(sets[0]);
  });
});

describe("computeProgressionSuggestion by tracking type", () => {
  it("extends the time for holds once every set reaches the top of the range", () => {
    const sets = [{ weight: 0, reps: 0, durationSeconds: 45 }, { weight: 0, reps: 0, durationSeconds: 46 }];
    const result = computeProgressionSuggestion(sets, 30, 45, 2.5, "DURATION");
    expect(result!.suggestedReps).toBe(50);
    expect(result!.suggested.durationSeconds).toBe(50);
  });

  it("moves holds up by the time step while still in range", () => {
    const result = computeProgressionSuggestion([{ weight: 0, reps: 0, durationSeconds: 30 }], 30, 45, 2.5, "DURATION");
    expect(result!.suggestedReps).toBe(35);
  });

  it("removes assistance rather than adding weight", () => {
    const sets = [{ weight: 20, reps: 10 }, { weight: 20, reps: 10 }];
    const result = computeProgressionSuggestion(sets, 8, 10, 5, "ASSISTED_BODYWEIGHT");
    expect(result!.suggestedWeight).toBe(15);
    expect(result!.suggestedReps).toBe(8);
  });

  it("never suggests negative assistance", () => {
    const result = computeProgressionSuggestion([{ weight: 2.5, reps: 10 }], 8, 10, 5, "ASSISTED_BODYWEIGHT");
    expect(result!.suggestedWeight).toBe(0);
    expect(result!.rationale).toMatch(/no assistance/);
  });

  it("works in minutes for cardio, whatever the stored seconds", () => {
    const sessions = [{ weight: 0, reps: 0, durationSeconds: 30 * 60, distanceMeters: 5000 }];
    const result = computeProgressionSuggestion(sessions, 20, 30, 2.5, "TIME_DISTANCE");
    expect(result!.suggestedReps).toBe(35);
    expect(result!.suggestedWeight).toBe(5); // keeps the 5 km distance input
    expect(result!.suggested.durationSeconds).toBe(35 * 60);
  });

  it("suggests adding weight to a bodyweight move at the top of the range", () => {
    const result = computeProgressionSuggestion([{ weight: 0, reps: 12 }], 8, 12, 2.5, "BODYWEIGHT_REPS");
    expect(result!.suggestedWeight).toBe(2.5);
  });
});
