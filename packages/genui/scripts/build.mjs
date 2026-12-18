// Builds `dist` with TypeScript, one module per source file, then gives each relative specifier
// the file extension Node's ESM loader wants (tsc leaves them as written), as packages/react does.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");

await rm(dist, { recursive: true, force: true });
execFileSync(process.execPath, [tsc, "-p", join(root, "tsconfig.build.json")], {
  stdio: "inherit",
});

const SPECIFIER = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])(\.{1,2}(?:\/[^"']*)?)\2/g;
async function files(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await files(path)));
    else if (/\.(js|d\.ts)$/.test(entry.name)) found.push(path);
  }
  return found;
}
for (const file of await files(dist)) {
  const source = await readFile(file, "utf8");
  const fixed = source.replace(SPECIFIER, (whole, lead, quote, specifier) => {
    if (/\.js$/.test(specifier)) return whole;
    const target = join(dirname(file), specifier);
    const suffix = existsSync(`${target}.js`) ? ".js" : "/index.js";
    return `${lead}${quote}${specifier}${suffix}${quote}`;
  });
  if (fixed !== source) await writeFile(file, fixed, "utf8");
}
