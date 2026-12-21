// Checks every contrast pair the theme generator enforces, in both schemes, at its targets, on what
// ships: `dist/tokens.css` (or, before a build, `createTheme(DEFAULT_THEME_INPUT)`, which the build
// writes). Exits 1 on any miss.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToCssVar } from "../src/generate-css";
import { type ContrastKind, createTheme, DEFAULT_THEME_INPUT } from "../src/theme";
import { readTokensCss, type SchemeValues, validateThemeContrast } from "../src/validate";

const ROOT = dirname(import.meta.dirname);
const CSS = join(ROOT, "dist", "tokens.css");

const theme = createTheme(DEFAULT_THEME_INPUT);
const valuesOf = (tokens: typeof theme.light) =>
  new Map(tokens.map((t) => [t.path.join("."), t.token.$value]));

let schemes: { light: SchemeValues; dark: SchemeValues };
let source: string;
if (existsSync(CSS)) {
  const names = new Map(theme.light.map((t) => [pathToCssVar(t.path), t.path.join(".")]));
  schemes = readTokensCss(readFileSync(CSS, "utf-8"), names);
  source = "dist/tokens.css";
} else {
  schemes = { light: valuesOf(theme.light), dark: valuesOf(theme.dark) };
  source = "createTheme(DEFAULT_THEME_INPUT) — dist/tokens.css is not built";
}

const results = validateThemeContrast(schemes);
console.log(`Contrast validation of ${source}`);
for (const r of results.filter((r) => !r.passes)) {
  console.log(
    `[FAIL] ${r.scheme} ${r.fg} on ${r.bg}: ${r.ratio.toFixed(2)}:1, needs ${r.required}:1 (${r.kind})`,
  );
}

// The weakest pair of each foreground, per scheme.
for (const scheme of ["light", "dark"] as const) {
  const weakest = new Map<string, (typeof results)[number]>();
  for (const r of results.filter((r) => r.scheme === scheme)) {
    const current = weakest.get(r.fg);
    if (current === undefined || r.ratio < current.ratio) weakest.set(r.fg, r);
  }
  console.log(`\n${scheme}:`);
  for (const r of weakest.values()) {
    console.log(
      `  [${r.passes ? "PASS" : "FAIL"}] ${r.fg.padEnd(30)} weakest ${r.ratio.toFixed(2)}:1 on ${r.bg} (need ${r.required}:1)`,
    );
  }
}

const failed = results.filter((r) => !r.passes);
const count = (kind: ContrastKind) => results.filter((r) => r.kind === kind).length;
const summary = `${results.length} pairs in two schemes: ${count("text")} text at 7:1, ${count("ui-text")} accent at 4.5:1, ${count("non-text")} non-text at 3:1`;
if (failed.length > 0) {
  console.error(`\nContrast validation FAILED — ${failed.length} of ${summary}`);
  process.exit(1);
}
console.log(`\nAll ${summary} pass`);
