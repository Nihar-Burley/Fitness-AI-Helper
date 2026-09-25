import { describe, it, expect } from "vitest";
import { isScheduledOn } from "./schedule";

describe("isScheduledOn", () => {
  it("matches when the date's weekday is in the schedule", () => {
    const monday = new Date("2026-09-21T09:00:00"); // a Monday
    expect(isScheduledOn([1, 4], monday)).toBe(true);
  });

  it("does not match when the date's weekday is absent", () => {
    const monday = new Date("2026-09-21T09:00:00");
    expect(isScheduledOn([2, 3], monday)).toBe(false);
  });

  it("returns false for an empty schedule", () => {
    expect(isScheduledOn([], new Date())).toBe(false);
  });
});
