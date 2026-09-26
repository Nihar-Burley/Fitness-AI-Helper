import { describe, expect, it } from "vitest";
import { STALE_SESSION_MS, staleSessionOutcome } from "./unfinishedSessions";

const HOUR = 60 * 60 * 1000;
const startedAt = new Date("2026-09-26T10:00:00Z");

describe("staleSessionOutcome", () => {
  it("leaves a recently active session open", () => {
    const lastSetAt = new Date(startedAt.getTime() + HOUR);
    expect(staleSessionOutcome({ startedAt, lastSetAt }, new Date(lastSetAt.getTime() + HOUR))).toBeNull();
  });

  it("measures idleness from the last set, not the start", () => {
    const lastSetAt = new Date(startedAt.getTime() + 5 * HOUR);
    const now = new Date(startedAt.getTime() + STALE_SESSION_MS + HOUR);
    expect(staleSessionOutcome({ startedAt, lastSetAt }, now)).toBeNull();
  });

  it("completes an idle session with sets, ending at its last set", () => {
    const lastSetAt = new Date(startedAt.getTime() + HOUR);
    const now = new Date(lastSetAt.getTime() + STALE_SESSION_MS);
    expect(staleSessionOutcome({ startedAt, lastSetAt }, now)).toEqual({
      status: "COMPLETED",
      completedAt: lastSetAt,
      durationSeconds: 3600,
    });
  });

  it("abandons an idle session with no sets", () => {
    const now = new Date(startedAt.getTime() + STALE_SESSION_MS);
    expect(staleSessionOutcome({ startedAt, lastSetAt: null }, now)).toEqual({
      status: "ABANDONED",
      completedAt: startedAt,
    });
  });
});
