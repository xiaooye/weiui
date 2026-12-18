import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chromium, defineConfig, devices } from "@playwright/test";

/** The dev server's port: `WUI_PORT` when set (another server may hold 3000), else 3000. */
const port = Number(process.env.WUI_PORT ?? 3000);

/**
 * The headless Chromium to launch when Playwright's own build is missing: the newest other build of
 * Playwright's headless shell on this machine, as `packages/browser-tests` does (its
 * `tests/engines.ts`), rather than downloading a browser. CI installs the right one.
 */
function otherChromium(): string | undefined {
  if (existsSync(chromium.executablePath())) return undefined;
  const folder =
    process.env.PLAYWRIGHT_BROWSERS_PATH ??
    (process.platform === "win32"
      ? join(process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local"), "ms-playwright")
      : process.platform === "darwin"
        ? join(homedir(), "Library", "Caches", "ms-playwright")
        : join(homedir(), ".cache", "ms-playwright"));
  if (!existsSync(folder)) return undefined;
  const builds = readdirSync(folder)
    .filter((name) => /^chromium_headless_shell-\d+$/.test(name))
    .sort((left, right) => Number(right.split("-")[1]) - Number(left.split("-")[1]));
  for (const build of builds)
    for (const platform of readdirSync(join(folder, build), { withFileTypes: true })) {
      if (!platform.isDirectory()) continue;
      for (const name of ["chrome-headless-shell.exe", "chrome-headless-shell"]) {
        const file = join(folder, build, platform.name, name);
        if (existsSync(file)) return file;
      }
    }
  return undefined;
}

/** `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` names the Chromium to launch; unset, the search above decides. */
const chromiumBuild = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ?? otherChromium();
if (
  chromiumBuild !== undefined &&
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH === undefined &&
  process.env.TEST_WORKER_INDEX === undefined
)
  console.warn(`Playwright's own Chromium build is not installed: using ${chromiumBuild}`);

/** The Composer's files also run in Firefox and WebKit: its canvas works by pointer and geometry. */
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
    baseURL: `http://localhost:${port}`,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(chromiumBuild === undefined
          ? {}
          : { launchOptions: { executablePath: chromiumBuild } }),
      },
    },
    { name: "firefox", testMatch: composerSpecs, use: devices["Desktop Firefox"] },
    { name: "webkit", testMatch: composerSpecs, use: devices["Desktop Safari"] },
  ],
  webServer: {
    command: process.env.PLAYWRIGHT_PRODUCTION
      ? `pnpm start --port ${port}`
      : `pnpm dev --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
