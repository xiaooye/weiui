import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3000);
const baseURL = `http://127.0.0.1:${port}`;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const composerSpecs = /[\\/]composer(?:-[\w-]+)?\.spec\.ts$/;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./.turbo/playwright/results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["html", { outputFolder: ".turbo/playwright/report" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], launchOptions: { executablePath } },
    },
    { name: "firefox", testMatch: composerSpecs, use: devices["Desktop Firefox"] },
    { name: "webkit", testMatch: composerSpecs, use: devices["Desktop Safari"] },
  ],
  webServer: {
    command: process.env.PLAYWRIGHT_PRODUCTION ? "pnpm start" : "pnpm dev",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
