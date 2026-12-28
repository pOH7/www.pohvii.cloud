import { defineConfig, devices } from "@playwright/test";

const playwrightPort = Number.parseInt(
  process.env.PLAYWRIGHT_PORT ?? "3100",
  10
);
const playwrightBaseURL = `http://127.0.0.1:${playwrightPort}`;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: "html",
  use: {
    baseURL: playwrightBaseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
  ],
  webServer: {
    command: `pnpm run build && pnpm exec wrangler dev --config wrangler.jsonc --env="" --local --port ${playwrightPort} --ip 127.0.0.1`,
    url: playwrightBaseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
