import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run build && npx next start -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // next-auth/react's client bundle bakes NEXTAUTH_URL in at build time to construct its own
    // API/redirect URLs - .env's value (port 4200, for local dev) would point the e2e build at
    // the wrong origin, which the app's CSP (connect-src 'self') then correctly blocks as
    // cross-origin. Override it to match the port this suite actually serves on.
    env: { NEXTAUTH_URL: "http://localhost:3100" },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
