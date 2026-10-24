import { describe, it, expect } from "vitest";
import { toCell } from "./exerciseNumbers";

describe("toCell", () => {
  it("splits weight × reps into the value and a kg unit, as in the design", () => {
    expect(toCell({ weight: 145, reps: 10 }, "WEIGHT_REPS")).toEqual({ value: "145 × 10", unit: "kg" });
    expect(toCell({ weight: 57.5, reps: 8 }, "WEIGHT_REPS")).toEqual({ value: "57.5 × 8", unit: "kg" });
  });

  it("uses the normal wording, with no separate unit, for other tracking types", () => {
    expect(toCell({ weight: 0, reps: 12 }, "BODYWEIGHT_REPS")).toEqual({ value: "12 reps", unit: null });
    expect(toCell({ weight: 0, reps: 0, durationSeconds: 45 }, "DURATION")).toEqual({ value: "45s", unit: null });
  });
});
