/*
 * WeiUI in a real browser. Every project is a point of the matrix: what Chromium can emulate
 * (theme, direction, forced colors, reduced motion, more contrast, a touch phone, a narrow window
 * with large text), and Firefox and WebKit where they are installed. `scenarios.spec.ts` runs
 * every shared behavior scenario on every runtime; `audit.spec.ts` visits every state the
 * scenarios reach on every fixture and audits it. See README.md.
 */
import { defineConfig, devices } from "@playwright/test";
import { otherChromium } from "./tests/engines";
import type { AuditKind, WuiOptions } from "./tests/harness";

// Firefox 1572 can crash when an accessibility scan precedes a role lookup (Playwright #44135).
const firefoxBuild = process.env.PLAYWRIGHT_FIREFOX_EXECUTABLE_PATH;

const port = Number(process.env.WUI_PORT ?? 4517);
const scenarios = /scenarios\.spec\.ts$/;
const audit = /audit\.spec\.ts$/;
const both = [scenarios, audit];
/** The AI components' own real-browser specs (ai-*.spec.ts). */
const aiSpecs = /ai-[a-z-]+\.spec\.ts$/;
/** Where anchored overlays are placed, measured (placement.spec.ts): each engine places its own way. */
const placement = /placement\.spec\.ts$/;
/** A Button's icons: their names in the accessibility tree, an icon-only button's size in layouts. */
const buttonIcons = /button-icons\.spec\.ts$/;
/** A filter chip's icon: inside its button, on the line of its text (chip-icons.spec.ts). */
const chipIcons = /chip-icons\.spec\.ts$/;
/** An element's own box against the root the other runtimes render, and its accessibility tree (host-boxes.spec.ts). */
const hostBoxes = /host-boxes\.spec\.ts$/;
/** The audits' own proof: each reports a piece of markup broken on purpose (audits-proof.spec.ts). */
const proof = /audits-proof\.spec\.ts$/;

/** Playwright's own Chromium build, or another one this machine has (see tests/engines.ts). */
const chromiumBuild = otherChromium();
if (chromiumBuild !== undefined && process.env.TEST_WORKER_INDEX === undefined)
  console.warn(`Playwright's own Chromium build is not installed: using ${chromiumBuild}`);
const chromiumLaunch =
  chromiumBuild === undefined ? {} : { launchOptions: { executablePath: chromiumBuild } };

const desktop = { ...devices["Desktop Chrome"], ...chromiumLaunch };

/** A Chromium project: desktop Chrome with `options` on top. */
const chromiumProject = (
  name: string,
  testMatch: RegExp | RegExp[],
  audits: readonly AuditKind[],
  use: Record<string, unknown> = {},
) => ({
  name,
  testMatch,
  use: { ...desktop, wuiAudits: audits, ...use },
});

export default defineConfig<WuiOptions>({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 4 : "75%",
  timeout: 60_000,
  expect: { timeout: 5_000 },
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never" }]]
    : [["dot"], ["html", { open: "never" }]],
  globalTeardown: "./tests/teardown.ts",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    // A trace per failure on CI. Locally, `--trace=retain-on-failure` when you want one: with a
    // Chromium build other than Playwright's own, saving it can take a minute per failure.
    trace: process.env.CI ? "retain-on-failure" : "off",
    actionTimeout: 10_000,
  },
  projects: [
    // Light, left to right: every scenario; axe (contrast at AA), the layout, WCAG's text spacing,
    // rendered non-text contrast and the focus indicator on every state; no single-character
    // shortcut on a fixture's first state. "char-keys" and "focus" are last: they move focus.
    chromiumProject(
      "chromium",
      [...both, aiSpecs, proof, placement, buttonIcons, chipIcons, hostBoxes],
      ["axe", "reflow", "text-spacing", "non-text", "char-keys", "focus"],
    ),
    chromiumProject("chromium-dark", audit, ["axe", "non-text", "focus"], {
      wuiTheme: "dark",
      colorScheme: "dark",
    }),
    chromiumProject("chromium-rtl", audit, ["axe", "reflow", "focus"], { wuiDir: "rtl" }),
    // These media features go through `contextOptions`: as top-level `use` options this
    // Playwright does not apply them (the self-test in tests/harness.ts says so if it happens).
    chromiumProject(
      "chromium-forced-colors",
      [audit, proof],
      ["axe-no-contrast", "forced-colors", "focus"],
      { contextOptions: { forcedColors: "active" } },
    ),
    chromiumProject("chromium-reduced-motion", both, ["motion"], {
      contextOptions: { reducedMotion: "reduce" },
    }),
    chromiumProject("chromium-contrast-more", audit, ["axe", "non-text", "focus"], {
      contextOptions: { contrast: "more" },
    }),
    // A touch phone: a coarse pointer, taps for clicks, every target measured against 44×44.
    {
      name: "chromium-touch",
      testMatch: [...both, buttonIcons, chipIcons, hostBoxes],
      use: { ...devices["Pixel 7"], ...chromiumLaunch, wuiTouch: true, wuiAudits: ["target-size"] },
    },
    // WCAG reflow: 320 CSS pixels wide, the browser's text size doubled.
    chromiumProject("chromium-reflow", audit, ["reflow", "focus"], {
      viewport: { width: 320, height: 640 },
      wuiTextScale: 2,
    }),
    // Other engines: skipped, with the reason, where they are not installed.
    {
      name: "firefox",
      testMatch: [...both, placement, buttonIcons, chipIcons, hostBoxes],
      use: {
        ...devices["Desktop Firefox"],
        ...(firefoxBuild ? { launchOptions: { executablePath: firefoxBuild } } : {}),
        wuiAudits: ["axe"],
      },
    },
    {
      name: "webkit",
      testMatch: [...both, placement, buttonIcons, chipIcons, hostBoxes],
      use: { ...devices["Desktop Safari"], wuiAudits: ["axe"] },
    },
    // `pnpm shots`: screenshots of one runtime, never compared (no baselines yet).
    ...(process.env.WUI_SHOTS === "1"
      ? [{ name: "shots", testMatch: /shots\.spec\.ts$/, use: { ...desktop } }]
      : []),
  ],
  webServer: {
    command: `node scripts/serve.mjs ${port}`,
    url: `http://127.0.0.1:${port}/react.html`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
