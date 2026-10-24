import { test, expect } from "@playwright/test";

test.describe("Workout UX improvements", () => {
  test("post-login landing, workout origin badges, bodyweight/hold inputs, unfinished workout prompt", async ({
    page,
  }) => {
    const email = `e2e-ux-${Date.now()}@example.com`;

    // Signing up lands on the workouts hub, not the marketing page.
    await page.goto("/register");
    await page.getByLabel("Name").fill("E2E UX User");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("TestPassword123!");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL("/workouts");

    // A signed-in user opening the login page is sent back to their workouts.
    await page.goto("/login");
    await expect(page).toHaveURL("/workouts");

    // One workout from a preset program, one built by hand - told apart in the list.
    const applied = await page.request.post("/api/workouts/templates/beginner-full-body/apply");
    expect(applied.status()).toBe(201);

    await page.goto("/workouts/new");
    await page.getByLabel("Name", { exact: true }).fill("Full Body");
    await page.getByRole("button", { name: "Create and add exercises" }).click();
    await expect(page).toHaveURL(/\/workouts\/[a-z0-9]+$/);
    await expect(page.getByText("Your own", { exact: true })).toBeVisible();

    const dialog = page.getByRole("dialog", { name: "Add exercises" });
    await page.getByRole("button", { name: "Add exercise", exact: true }).click();
    const search = dialog.getByPlaceholder("Search exercises");
    await search.fill("Pull-Up");
    await page.waitForTimeout(500);
    await dialog.getByRole("button", { name: /^Add / }).first().click();
    await search.fill("Plank");
    await page.waitForTimeout(500);
    await dialog.getByRole("button", { name: /^Add / }).first().click();
    await dialog.getByRole("button", { name: /^Done/ }).click();

    await page.goto("/workouts");
    const list = page.getByRole("list", { name: "Your workouts" });
    await expect(list.getByText("From Beginner Full Body")).toBeVisible();
    await expect(list.getByText("Your own", { exact: true })).toHaveCount(1);

    // Pull-ups ask for reps only; added weight is opt-in.
    const customCard = list.locator("article").filter({ hasText: "Your own" });
    await customCard.getByRole("button", { name: "Start Full Body" }).click();
    await expect(page).toHaveURL(/\/workout\/session\//);
    await expect(page.getByRole("heading", { name: /^Pull-Up$/i })).toBeVisible();
    await expect(page.getByRole("spinbutton", { name: "Reps" })).toBeVisible();
    await expect(page.getByRole("spinbutton", { name: "Added weight (kg)" })).toHaveCount(0);

    await page.getByRole("button", { name: /Add weight/ }).click();
    await expect(page.getByRole("spinbutton", { name: "Added weight (kg)" })).toBeVisible();
    await page.getByRole("button", { name: "Remove added weight" }).click();
    await expect(page.getByRole("spinbutton", { name: "Added weight (kg)" })).toHaveCount(0);

    await page.getByRole("spinbutton", { name: "Reps" }).fill("10");
    await page.getByRole("button", { name: "Complete Set" }).click();
    await expect(page.getByText("Set 1: 10 reps")).toBeVisible();

    // Planks ask for time only, with the hold timer showing the target.
    await page.getByRole("button", { name: "Next Exercise" }).click();
    await expect(page.getByRole("heading", { name: /^Plank$/i })).toBeVisible();
    await expect(page.getByRole("spinbutton", { name: "Time (sec)" })).toBeVisible();
    await expect(page.getByRole("spinbutton", { name: "Added weight (kg)" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Start hold timer" })).toBeVisible();
    await expect(page.getByText("Target 30s")).toBeVisible();

    // Leaving without finishing: Progress explains why the sets aren't counted yet.
    await page.goto("/progress");
    const unfinished = page.getByRole("status").filter({ hasText: "Unfinished: Full Body" });
    await expect(unfinished).toBeVisible();
    await expect(unfinished.getByText(/1 set logged/)).toBeVisible();
    await unfinished.getByRole("link", { name: "Resume" }).click();
    await expect(page).toHaveURL(/\/workout\/session\//);
  });

  test("the muscle tile shows one legend, and switches to 3D and back", async ({ page }) => {
    await page.goto("/exercises/barbell-bench-press");
    await expect(page.getByText("Chest (main)", { exact: true })).toHaveCount(1);
    await page.getByRole("button", { name: "View in 3D" }).click();
    await page.getByRole("button", { name: "Back to 2D" }).click();
    await expect(page.getByText("Chest (main)", { exact: true })).toHaveCount(1);
  });
});
