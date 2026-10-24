import { test, expect } from "@playwright/test";

test.describe("Core retention loop", () => {
  test("sign up, build a workout, run it, and see it in history + progress", async ({ page }) => {
    const email = `e2e-${Date.now()}@example.com`;

    await page.goto("/register");
    await page.getByLabel("Name").fill("E2E Test User");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("TestPassword123!");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL("/workouts");

    await page.goto("/workouts/new");
    await page.getByLabel("Name", { exact: true }).fill("E2E Push Day");
    await page.getByRole("button", { name: "Create and add exercises" }).click();
    await expect(page).toHaveURL(/\/workouts\/[a-z0-9]+$/);

    const dialog = page.getByRole("dialog", { name: "Add exercises" });

    await page.getByRole("button", { name: "Add exercise", exact: true }).click();
    const search = dialog.getByPlaceholder("Search exercises");

    await search.fill("Barbell Bench Press");
    await page.waitForTimeout(400);
    await dialog.getByRole("button", { name: /^Add / }).first().click();

    await search.fill("Overhead Barbell Press");
    await page.waitForTimeout(400);
    await dialog.getByRole("button", { name: /^Add / }).first().click();

    await dialog.getByRole("button", { name: /^Done/ }).click();
    await expect(page.getByText("Barbell Bench Press").first()).toBeVisible();
    await expect(page.getByText("Overhead Barbell Press").first()).toBeVisible();

    // Start the workout.
    await page.getByRole("button", { name: "Start workout" }).click();
    await expect(page).toHaveURL(/\/workout\/session\//);

    await expect(page.getByRole("heading", { name: /Barbell Bench Press/i })).toBeVisible();

    // Log 2 sets on the first exercise.
    for (let i = 0; i < 2; i++) {
      await page.getByRole("spinbutton", { name: "Weight (kg)" }).fill("60");
      await page.getByRole("spinbutton", { name: "Reps" }).fill("8");
      await page.getByRole("button", { name: "Complete Set" }).click();
      await page.waitForTimeout(300);
    }

    // Rest timer should now be visible with pause/skip controls.
    const timer = page.getByRole("timer");
    await expect(timer).toBeVisible();
    await timer.getByRole("button", { name: "Skip" }).click();

    await page.getByRole("button", { name: "Next Exercise" }).click();
    await expect(page.getByRole("heading", { name: /Overhead Barbell Press/i })).toBeVisible();

    await page.getByRole("spinbutton", { name: "Weight (kg)" }).fill("40");
    await page.getByRole("spinbutton", { name: "Reps" }).fill("8");
    await page.getByRole("button", { name: "Complete Set" }).click();
    await page.waitForTimeout(300);

    await page.getByRole("button", { name: "Finish Workout" }).click();
    // Not every exercise had all 3 target sets logged, so this opens the "finish early" confirm.
    await page.getByRole("button", { name: "Finish anyway" }).click();
    await expect(page).toHaveURL(/\/history\//);
    await expect(page.getByText("kg volume")).toBeVisible();

    await page.goto("/history");
    // .first() guards against a known, documented streaming-SSR artifact on this route where the
    // same content can transiently render twice before Next's hydration script reconciles it.
    await expect(page.getByText("E2E Push Day").first()).toBeVisible();

    await page.goto("/progress");
    await expect(page.getByRole("heading", { name: "Progress" })).toBeVisible();
    // .first() - same documented streaming-SSR duplicate-render artifact as the /history check above.
    await expect(page.getByText("workouts", { exact: true }).first()).toBeVisible();
  });
});
