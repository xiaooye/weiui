// tsc leaves relative specifiers as they are written; Node's ESM loader wants the file's extension.
import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const SPECIFIER = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])(\.{1,2}\/[^"']+)\2/g;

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
    if (/\.(js|json)$/.test(specifier)) return whole;
    const target = join(dirname(file), specifier);
    const suffix = existsSync(`${target}.js`) ? ".js" : "/index.js";
    return `${lead}${quote}${specifier}${suffix}${quote}`;
  });
  if (fixed !== source) await writeFile(file, fixed, "utf8");
}
