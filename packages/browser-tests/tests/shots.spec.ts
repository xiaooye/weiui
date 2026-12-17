/*
 * `pnpm shots`: every fixture of one runtime (`WUI_RUNTIME`, default react) in light and dark,
 * left to right and right to left, in every state its scenarios reach, written to
 * `screenshots/<runtime>/` (git-ignored) for `scripts/shots.mjs` to lay out on a contact sheet.
 * Nothing is compared: there are no baselines yet.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { requiredFixtures } from "@weiui/scenarios";
import { RUNTIMES, type Runtime, test } from "./harness";

const runtime = (process.env.WUI_RUNTIME ?? "react") as Runtime;
if (!RUNTIMES.includes(runtime))
  throw new Error(`WUI_RUNTIME must be one of ${RUNTIMES.join(", ")}`);
const folder = fileURLToPath(new URL(`../screenshots/${runtime}/`, import.meta.url));

for (const theme of ["light", "dark"] as const)
  for (const dir of ["ltr", "rtl"] as const)
    test.describe(`${theme} ${dir}`, () => {
      test.use({ wuiTheme: theme, wuiDir: dir, wuiAudits: ["screenshot"] });
      for (const fixture of requiredFixtures())
        test(fixture, async ({ page, wui }) => {
          const { fixtures } = await wui.open(runtime);
          test.skip(!fixtures.includes(fixture), `${runtime} has no fixture "${fixture}"`);
          await page.evaluate((name) => window.__wui!.visit(name), fixture);
          const out = join(folder, fixture, `${theme}-${dir}`);
          rmSync(out, { recursive: true, force: true });
          mkdirSync(out, { recursive: true });
          const states = wui.shots.map(({ label, png }, index) => {
            const file = `${String(index).padStart(2, "0")}.png`;
            writeFileSync(join(out, file), png);
            return { file, label };
          });
          writeFileSync(join(out, "states.json"), JSON.stringify(states, null, 2));
        });
    });
