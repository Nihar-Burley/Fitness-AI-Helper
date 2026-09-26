import { describe, expect, it } from "vitest";
import { DEFAULT_POST_LOGIN_PATH, postLoginRedirect } from "./postLoginRedirect";

describe("postLoginRedirect", () => {
  it("defaults to the workouts hub", () => {
    expect(postLoginRedirect(null)).toBe(DEFAULT_POST_LOGIN_PATH);
    expect(postLoginRedirect("")).toBe(DEFAULT_POST_LOGIN_PATH);
    expect(postLoginRedirect("/")).toBe(DEFAULT_POST_LOGIN_PATH);
  });

  it("keeps a same-origin callback path", () => {
    expect(postLoginRedirect("/progress")).toBe("/progress");
    expect(postLoginRedirect("/workouts/abc?tab=edit")).toBe("/workouts/abc?tab=edit");
  });

  it("rejects off-site and auth-page callbacks", () => {
    expect(postLoginRedirect("https://evil.example")).toBe(DEFAULT_POST_LOGIN_PATH);
    expect(postLoginRedirect("//evil.example")).toBe(DEFAULT_POST_LOGIN_PATH);
    expect(postLoginRedirect("/\\evil.example")).toBe(DEFAULT_POST_LOGIN_PATH);
    expect(postLoginRedirect("/login")).toBe(DEFAULT_POST_LOGIN_PATH);
    expect(postLoginRedirect("/register?x=1")).toBe(DEFAULT_POST_LOGIN_PATH);
  });
});
