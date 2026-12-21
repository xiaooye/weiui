/*
 * Every fixture of every runtime, in every state its scenarios reach (open, closed, each step on
 * the way): each new state is audited with the project's audits — axe, target sizes, reflow,
 * text spacing, non-text contrast, forced colors, motion — and the element focus is on is looked
 * at after every action. What is found is compared with `known/findings.json`: a new finding
 * fails, and so does a listed one that is gone. `WUI_RECORD=1` writes what was found instead.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { requiredFixtures } from "@weiui/scenarios";
import { INTEGRATION_FIXTURES, INTEGRATION_RUNTIME } from "../src/page/integrations";
import { engineMissing, expect, RUNTIMES, test } from "./harness";

const here = fileURLToPath(new URL("..", import.meta.url));
/**
 * A listed finding: what was measured, or that with why it is listed and who is to fix it
 * (`owner: "core"`: the fix is in a Core controller or a blueprint, not in a style sheet).
 */
type Listed = string | { detail: string; reason: string; owner: string };
type Known = Record<string, Record<string, Record<string, Record<string, Listed>>>>;
const known = JSON.parse(readFileSync(join(here, "known/findings.json"), "utf8")) as Known;

test.skip(({ browserName }) => engineMissing(browserName) !== undefined, "engine not installed");

for (const runtime of RUNTIMES)
  test.describe(runtime, () => {
    // The shared scenarios' fixtures, and for React the pages of its integrations.
    for (const fixture of [
      ...requiredFixtures(),
      ...(runtime === INTEGRATION_RUNTIME ? INTEGRATION_FIXTURES : []),
    ])
      test(fixture, async ({ page, wui, browserName }, testInfo) => {
        test.skip(engineMissing(browserName) !== undefined, engineMissing(browserName));
        const { fixtures } = await wui.open(runtime);
        test.skip(!fixtures.includes(fixture), `${runtime} has no fixture "${fixture}"`);
        const failed = await page.evaluate((name) => window.__wui!.visit(name), fixture);
        for (const [key, error] of Object.entries(failed))
          testInfo.annotations.push({
            type: "scenario failed on the way",
            description: `${key}: ${error}`,
          });

        const found = Object.fromEntries(
          [...wui.findings].map(([key, { detail, states }]) => [
            key,
            `${detail} [${[...states].slice(0, 3).join(" | ")}${states.size > 3 ? " …" : ""}]`,
          ]),
        );
        const project = testInfo.project.name;
        if (process.env.WUI_RECORD === "1") {
          const folder = join(here, ".findings");
          mkdirSync(folder, { recursive: true });
          writeFileSync(
            join(folder, `${project}~${runtime}~${fixture}.json`),
            JSON.stringify(found, null, 2),
          );
          return;
        }
        const listed = known[project]?.[runtime]?.[fixture] ?? {};
        const fresh = Object.keys(found).filter((key) => !(key in listed));
        const gone = Object.keys(listed).filter((key) => !(key in found));
        expect(
          { new: fresh.map((key) => `${key} — ${found[key]}`), gone },
          "audit findings: a new one is a regression (or record it: WUI_RECORD=1); a gone one comes off known/findings.json",
        ).toEqual({ new: [], gone: [] });
      });
  });
