/*
 * Which browser engines this machine has. Playwright looks for the exact build its version was
 * made with; a machine may hold another build of Chromium (installed by another Playwright). That
 * one is used instead, and said so, rather than downloading a browser. CI installs the right ones.
 */
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { type BrowserType, chromium, firefox, webkit } from "@playwright/test";

const engines: Record<string, BrowserType> = { chromium, firefox, webkit };

/** Where Playwright keeps its browsers on this machine. */
function browsersFolder(): string {
  if (process.env.PLAYWRIGHT_BROWSERS_PATH) return process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (process.platform === "win32")
    return join(process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local"), "ms-playwright");
  if (process.platform === "darwin") return join(homedir(), "Library", "Caches", "ms-playwright");
  return join(homedir(), ".cache", "ms-playwright");
}

/**
 * The headless Chromium to launch when Playwright's own build is missing: the newest other
 * build of Playwright's headless shell on this machine, or `undefined`.
 */
export function otherChromium(): string | undefined {
  if (existsSync(chromium.executablePath())) return undefined;
  const folder = browsersFolder();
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

/** Why `browserName` cannot run here, or `undefined` when it can. */
export function engineMissing(browserName: string): string | undefined {
  const engine = engines[browserName];
  if (engine === undefined) return `Playwright has no engine called ${browserName}`;
  const executable =
    browserName === "firefox" && process.env.PLAYWRIGHT_FIREFOX_EXECUTABLE_PATH
      ? process.env.PLAYWRIGHT_FIREFOX_EXECUTABLE_PATH
      : engine.executablePath();
  if (existsSync(executable)) return undefined;
  if (browserName === "chromium" && otherChromium() !== undefined) return undefined;
  if (process.env.CI) throw new Error(`Missing ${browserName} executable in CI: ${executable}`);
  return `${browserName} is not installed here: \`pnpm --filter @weiui/browser-tests exec playwright install ${browserName}\` (CI installs it)`;
}
