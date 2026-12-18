/*
 * After a run with `WUI_RECORD=1`: merges what each audit found (`.findings/`) into
 * `known/findings.json`, replacing the entries of the project × runtime × fixture runs that ran.
 */
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** What was measured, or that with why it is listed and who fixes it (see tests/audit.spec.ts). */
type Listed = string | { detail: string; reason: string; owner: string };
type Known = Record<string, Record<string, Record<string, Record<string, Listed>>>>;

export default function teardown(): void {
  if (process.env.WUI_RECORD !== "1") return;
  const root = fileURLToPath(new URL("..", import.meta.url));
  const folder = join(root, ".findings");
  if (!existsSync(folder)) return;
  const file = join(root, "known/findings.json");
  const known = JSON.parse(readFileSync(file, "utf8")) as Known;
  for (const name of readdirSync(folder)) {
    const [project, runtime, fixture] = name.replace(/\.json$/, "").split("~") as [
      string,
      string,
      string,
    ];
    const found = JSON.parse(readFileSync(join(folder, name), "utf8")) as Record<string, string>;
    known[project] ??= {};
    known[project][runtime] ??= {};
    // A finding listed with a reason and an owner keeps them; only what was measured is renewed.
    const before = known[project][runtime][fixture] ?? {};
    const merged: Record<string, Listed> = {};
    for (const [key, detail] of Object.entries(found)) {
      const listed = before[key];
      merged[key] = typeof listed === "object" ? { ...listed, detail } : detail;
    }
    if (Object.keys(merged).length === 0) delete known[project][runtime][fixture];
    else known[project][runtime][fixture] = merged;
  }
  const sorted = (value: unknown): unknown =>
    value !== null && typeof value === "object"
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, sorted((value as Record<string, unknown>)[key])])
            .filter(
              ([, inner]) => typeof inner !== "object" || Object.keys(inner as object).length > 0,
            ),
        )
      : value;
  writeFileSync(file, `${JSON.stringify(sorted(known), null, 2)}\n`);
  rmSync(folder, { recursive: true, force: true });
  console.log(`Recorded the audit findings in ${file}`);
}
