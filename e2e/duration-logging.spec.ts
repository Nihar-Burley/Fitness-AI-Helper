import { test, expect } from "@playwright/test";

test.describe("Tracking types", () => {
  test("a timed hold is logged in seconds with the hold timer and shows as time in history", async ({ page }) => {
    const email = `e2e-duration-${Date.now()}@example.com`;

    await page.goto("/register");
    await page.getByLabel("Name").fill("E2E Duration User");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("TestPassword123!");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL("/workouts");

    await page.goto("/workouts/new");
    await page.getByLabel("Workout name").fill("E2E Core Day");
    await page.getByRole("button", { name: "Create workout" }).click();
    await expect(page).toHaveURL(/\/workouts\/[a-z0-9]+$/);

    const dialog = page.getByRole("dialog", { name: "Add Exercise" });
    await page.getByRole("button", { name: "Add Exercise" }).click();
    await dialog.getByPlaceholder("Search exercises...").fill("Plank");
    await page.waitForTimeout(500);
    await dialog.getByRole("button", { name: "Add", exact: true }).first().click();
    await dialog.getByRole("button", { name: "Close" }).last().click();

    // The builder shows the target in seconds, not reps.
    await expect(page.getByText(/3 × 30-45s/)).toBeVisible();

    await page.getByRole("button", { name: "Start Workout" }).click();
    await expect(page).toHaveURL(/\/workout\/session\//);
    await expect(page.getByRole("heading", { name: /^Plank$/i })).toBeVisible();

    // Timed inputs instead of weight x reps.
    await expect(page.getByRole("spinbutton", { name: "Time (sec)" })).toBeVisible();
    await expect(page.getByRole("spinbutton", { name: "Reps" })).toHaveCount(0);

    // The hold timer fills the time field when stopped.
    await page.getByRole("button", { name: "Start hold timer" }).click();
    await page.waitForTimeout(2200);
    await page.getByRole("button", { name: "Stop hold timer" }).click();
    const timed = Number(await page.getByRole("spinbutton", { name: "Time (sec)" }).inputValue());
    expect(timed).toBeGreaterThanOrEqual(2);

    // Then log an explicit value.
    await page.getByRole("spinbutton", { name: "Time (sec)" }).fill("40");
    await page.getByRole("button", { name: "Complete Set" }).click();
    await expect(page.getByText("Set 1: 40s")).toBeVisible();
    await expect(page.getByText(/New PR! Plank: 40s/)).toBeVisible();

    await page.getByRole("button", { name: "Finish Workout" }).click();
    await page.getByRole("button", { name: "Finish anyway" }).click();
    await expect(page).toHaveURL(/\/history\//);
    await expect(page.getByText("Set 1: 40s")).toBeVisible();
  });
});
