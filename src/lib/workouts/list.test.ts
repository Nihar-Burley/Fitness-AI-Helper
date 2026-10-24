import { describe, it, expect } from "vitest";
import { lastDoneLabel, repeatLabel, workoutMetaLine } from "./list";

// Sunday 27 Sep 2026, local time.
const now = new Date(2026, 8, 27, 18, 0);

describe("repeatLabel", () => {
  it("lists repeat days Monday first", () => {
    expect(repeatLabel([1])).toBe("Every Mon");
    expect(repeatLabel([4, 1])).toBe("Every Mon and Thu");
    expect(repeatLabel([0, 5, 1, 3])).toBe("Every Mon, Wed, Fri and Sun");
    expect(repeatLabel([0, 1, 2, 3, 4, 5, 6])).toBe("Every day");
  });
  it("returns null when the workout doesn't repeat", () => {
    expect(repeatLabel([])).toBeNull();
  });
});

describe("lastDoneLabel", () => {
  it("uses today and yesterday by calendar day", () => {
    expect(lastDoneLabel(new Date(2026, 8, 27, 0, 5), now)).toBe("Done today");
    expect(lastDoneLabel(new Date(2026, 8, 26, 23, 50), now)).toBe("Done yesterday");
  });
  it("shows a short date, with the year only for other years", () => {
    expect(lastDoneLabel(new Date(2026, 8, 19), now)).toBe("Done 19 Sep");
    expect(lastDoneLabel(new Date(2025, 11, 30), now)).toBe("Done 30 Dec 2025");
  });
  it("says never done without a completed session", () => {
    expect(lastDoneLabel(null, now)).toBe("Never done");
  });
});

describe("workoutMetaLine", () => {
  it("prefers repeat days over the day label", () => {
    expect(workoutMetaLine({ scheduledWeekdays: [1], dayLabel: "Day 1", lastDoneAt: new Date(2026, 8, 27) }, now)).toBe(
      "Every Mon · Done today"
    );
  });
  it("falls back to the day label, then to the last-done part alone", () => {
    expect(workoutMetaLine({ scheduledWeekdays: [], dayLabel: "Day 1", lastDoneAt: new Date(2026, 8, 19) }, now)).toBe(
      "Day 1 · Done 19 Sep"
    );
    expect(workoutMetaLine({ scheduledWeekdays: [], dayLabel: "  ", lastDoneAt: null }, now)).toBe("Never done");
  });
});
