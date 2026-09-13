import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("mobile layout shows bottom nav and no horizontal overflow on key pages", async ({ page }) => {
  for (const path of ["/", "/exercises", "/exercises/barbell-bench-press", "/login"]) {
    await page.goto(path);
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(hasOverflow, `horizontal overflow on ${path}`).toBe(false);
  }

  await page.goto("/exercises");
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
});
