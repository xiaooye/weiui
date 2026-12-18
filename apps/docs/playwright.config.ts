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

const chromiumBuild = otherChromium();
if (chromiumBuild !== undefined && process.env.TEST_WORKER_INDEX === undefined)
  console.warn(`Playwright's own Chromium build is not installed: using ${chromiumBuild}`);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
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
  ],
  webServer: {
    command: `pnpm dev --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
