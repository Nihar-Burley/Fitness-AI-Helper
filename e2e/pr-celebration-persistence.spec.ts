import { test, expect } from "@playwright/test";

test.describe("PR celebration persistence", () => {
  test("shows once, dismisses, and does not reappear after navigating away and back", async ({ page }) => {
    const email = `e2e-pr-${Date.now()}@example.com`;

    await page.goto("/register");
    await page.getByLabel("Name").fill("E2E PR User");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("TestPassword123!");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL("/workouts");

    await page.goto("/workouts/new");
    await page.getByLabel("Name", { exact: true }).fill("E2E PR Day");
    await page.getByRole("button", { name: "Create and add exercises" }).click();
    await expect(page).toHaveURL(/\/workouts\/[a-z0-9]+$/);

    const dialog = page.getByRole("dialog", { name: "Add exercises" });
    await page.getByRole("button", { name: "Add exercise", exact: true }).click();
    const search = dialog.getByPlaceholder("Search exercises");
    await search.fill("Barbell Bench Press");
    await page.waitForTimeout(400);
    await dialog.getByRole("button", { name: /^Add / }).first().click();
    await dialog.getByRole("button", { name: /^Done/ }).click();

    await page.getByRole("button", { name: "Start workout" }).click();
    await expect(page).toHaveURL(/\/workout\/session\//);
    const sessionUrl = page.url();

    await expect(page.getByRole("heading", { name: /Barbell Bench Press/i })).toBeVisible();

    // A brand-new user's first-ever logged set for an exercise is always a PR (no prior best),
    // so this deterministically triggers the celebration.
    await page.getByRole("spinbutton", { name: "Weight (kg)" }).fill("60");
    await page.getByRole("spinbutton", { name: "Reps" }).fill("8");
    await page.getByRole("button", { name: "Complete Set" }).click();

    const prCelebration = page.getByText(/New PR!/);
    await expect(prCelebration).toBeVisible();

    // The celebration has no manual close button - it auto-plays and dismisses itself, which is
    // when the app marks the personal record "seen" on the server.
    const seenRequest = page.waitForResponse(
      (res) => res.request().method() === "PATCH" && /\/api\/personal-records\/.+\/seen$/.test(new URL(res.url()).pathname)
    );
    await expect(prCelebration).toBeHidden({ timeout: 6000 });
    await seenRequest;

    // Navigate away and back to the same in-progress session.
    await page.goto("/workouts");
    await page.goto(sessionUrl);
    await expect(page.getByRole("heading", { name: /Barbell Bench Press/i })).toBeVisible();

    await expect(page.getByText(/New PR!/)).toHaveCount(0);

    // A hard refresh of the same page must not resurrect it either.
    await page.reload();
    await expect(page.getByRole("heading", { name: /Barbell Bench Press/i })).toBeVisible();
    await expect(page.getByText(/New PR!/)).toHaveCount(0);
  });
});
