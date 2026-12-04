import { defineConfig, devices } from "@playwright/test";

/*
 * Playwright runs END-TO-END tests: it starts the real app, opens a real
 * browser, and clicks through pages like a patient would.
 *
 * Tests run against a production build, the same code users get.
 * Each test runs twice: on a desktop browser and on a phone-sized one.
 */
const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI, // stop a stray test.only from skipping tests in CI
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure", // a step-by-step recording to debug failures
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
