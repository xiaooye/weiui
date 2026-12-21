// Lint and type-check exemptions only go down. The count of exemption comments in the source is
// compared with the number recorded in scripts/baselines/exemptions.txt: more than that fails.
//
//   node scripts/check-exemptions.mjs           compare
//   node scripts/check-exemptions.mjs --write   record today's count, if it is lower
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const recordFile = join(root, "scripts", "baselines", "exemptions.txt");
const write = process.argv.includes("--write");
const exemption = /biome-ignore|@ts-ignore|@ts-expect-error|@ts-nocheck|eslint-disable/g;
const skipped = new Set([
  "node_modules",
  "dist",
  ".next",
  ".turbo",
  ".open-next",
  "coverage",
  "baselines",
]);

function count(folder) {
  let total = 0;
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (skipped.has(entry.name)) continue;
    const path = join(folder, entry.name);
    if (entry.isDirectory()) total += count(path);
    else if (
      /\.(m?[jt]sx?|css|svelte|vue)$/.test(entry.name) &&
      !entry.name.startsWith("check-exemptions")
    )
      total += readFileSync(path, "utf8").match(exemption)?.length ?? 0;
  }
  return total;
}

const now = ["packages", "apps", "scripts"].reduce(
  (sum, folder) => sum + count(join(root, folder)),
  0,
);
const recorded = existsSync(recordFile)
  ? Number(readFileSync(recordFile, "utf8").trim())
  : undefined;

if (write) {
  if (recorded !== undefined && now > recorded) {
    console.error(
      `Exemptions went up, from ${recorded} to ${now}: that is not recorded. Remove the new ones.`,
    );
    process.exit(1);
  }
  writeFileSync(recordFile, `${now}\n`);
  console.log(`Exemptions recorded: ${now}.`);
} else if (recorded === undefined) {
  console.error("No exemption count is recorded yet: run `pnpm exemptions:update`.");
  process.exit(1);
} else if (now > recorded) {
  console.error(
    `Exemptions: ${now}, and ${recorded} are recorded. A new exemption is not the way; fix the finding.`,
  );
  process.exit(1);
} else {
  console.log(
    `Exemptions: ${now}${now < recorded ? ` (down from ${recorded} — run \`pnpm exemptions:update\`)` : ""}.`,
  );
}
