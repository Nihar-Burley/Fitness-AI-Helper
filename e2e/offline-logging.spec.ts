import { test, expect } from "@playwright/test";

test("a set logged while offline is queued, synced on reconnect, and never lost", async ({ page, context }) => {
  const email = `e2e-offline-${Date.now()}@example.com`;

  await page.goto("/register");
  await page.getByLabel("Name").fill("Offline Test User");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("TestPassword123!");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/workouts");

  await page.goto("/workouts/new");
  await page.getByLabel("Name", { exact: true }).fill("Offline Test Workout");
  await page.getByRole("button", { name: "Create and add exercises" }).click();
  await expect(page).toHaveURL(/\/workouts\/[a-z0-9]+$/);

  await page.getByRole("button", { name: "Add exercise", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add exercises" });
  await dialog.getByPlaceholder("Search exercises").fill("Barbell Curl");
  await page.waitForTimeout(400);
  await dialog.getByRole("button", { name: /^Add / }).first().click();
  await dialog.getByRole("button", { name: /^Done/ }).click();

  await page.getByRole("button", { name: "Start workout" }).click();
  await expect(page).toHaveURL(/\/workout\/session\//);

  // Go offline and log a set - it must be accepted locally, not lost.
  await context.setOffline(true);

  await page.getByRole("spinbutton", { name: "Weight (kg)" }).fill("30");
  await page.getByRole("spinbutton", { name: "Reps" }).fill("10");
  await page.getByRole("button", { name: "Complete Set" }).click();

  await expect(page.getByText("Pending sync")).toBeVisible();
  await expect(page.getByText(/offline/i).first()).toBeVisible();

  // Reconnect - the queued set should sync automatically.
  await context.setOffline(false);
  await expect(page.getByText("Pending sync")).toBeHidden({ timeout: 20000 });

  // Finish the workout and confirm the set survived the offline round-trip.
  await page.getByRole("button", { name: "Finish Workout" }).click();
  // Only 1 of the exercise's 3 target sets was logged, so this opens the "finish early" confirm.
  await page.getByRole("button", { name: "Finish anyway" }).click();
  await expect(page).toHaveURL(/\/history\//);
  await expect(page.getByText("30 kg × 10")).toBeVisible();
});
