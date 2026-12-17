import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { generateDarkTokens } from "../src/dark-mode";
import { toDtcg } from "../src/dtcg";
import { flatten } from "../src/flatten";
import { generateCss, generateDarkCss } from "../src/generate-css";
import { generateDts, generateJs, generateTs } from "../src/generate-ts";
import { resolveReferences } from "../src/resolve";
import { sourceDarkTokens } from "../src/sources";
import type { TokenGroup } from "../src/types";

const ROOT = dirname(import.meta.dirname);
const SRC = join(ROOT, "src");
const DIST = join(ROOT, "dist");

const primitiveFiles = [
  "primitives/color.json",
  "primitives/spacing.json",
  "primitives/typography.json",
  "primitives/shape.json",
  "primitives/shadow.json",
  "primitives/motion.json",
  "primitives/z-index.json",
  "primitives/breakpoint.json",
];

const merged: TokenGroup = {};
for (const file of primitiveFiles) {
  const content = JSON.parse(readFileSync(join(SRC, file), "utf-8"));
  deepMerge(merged, content);
}
const semantic = JSON.parse(readFileSync(join(SRC, "semantic.json"), "utf-8"));
deepMerge(merged, semantic);

const flat = flatten(merged);
const resolved = resolveReferences(flat);

mkdirSync(DIST, { recursive: true });
writeFileSync(join(DIST, "tokens.css"), generateCss(resolved));

// Append dark mode
const darkTokens = generateDarkTokens(resolved);
const darkCss = generateDarkCss(darkTokens);
const lightCss = readFileSync(join(DIST, "tokens.css"), "utf-8");
writeFileSync(join(DIST, "tokens.css"), `${lightCss}\n${darkCss}`);

// Keep the TypeScript source artifact for tooling while also emitting the
// JavaScript and declaration files advertised by package.json exports.
writeFileSync(join(DIST, "index.ts"), generateTs(resolved));
writeFileSync(join(DIST, "index.js"), generateJs(resolved));
writeFileSync(join(DIST, "index.d.ts"), generateDts(resolved));
writeFileSync(
  join(DIST, "tokens.json"),
  JSON.stringify(
    Object.fromEntries(resolved.map((t) => [t.path.join("."), t.token.$value])),
    null,
    2,
  ),
);

// The same tokens in Design Tokens Community Group format: light, and the full dark set.
writeFileSync(
  join(DIST, "tokens.dtcg.json"),
  `${JSON.stringify(toDtcg(resolved, "WeiUI design tokens, light scheme"), null, 2)}\n`,
);
writeFileSync(
  join(DIST, "tokens.dtcg.dark.json"),
  `${JSON.stringify(toDtcg(sourceDarkTokens(resolved), "WeiUI design tokens, dark scheme"), null, 2)}\n`,
);

console.log(`Done — ${resolved.length} tokens generated`);
console.log(`  dist/tokens.css`);
console.log(`  dist/index.ts`);
console.log(`  dist/index.js`);
console.log(`  dist/index.d.ts`);
console.log(`  dist/tokens.json`);
console.log(`  dist/tokens.dtcg.json`);
console.log(`  dist/tokens.dtcg.dark.json`);

function deepMerge(target: TokenGroup, source: TokenGroup): void {
  for (const [key, value] of Object.entries(source)) {
    if (
      typeof value === "object" &&
      value !== null &&
      !("$value" in value) &&
      typeof target[key] === "object" &&
      target[key] !== null &&
      !("$value" in (target[key] as object))
    ) {
      deepMerge(target[key] as TokenGroup, value as TokenGroup);
    } else {
      target[key] = value;
    }
  }
}
