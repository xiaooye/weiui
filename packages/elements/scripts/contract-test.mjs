// The package's contract with its consumers, on the built `dist`: importing registers nothing and
// touches no page global; every element family has its `define…()`; each subpath brings only its
// own element; the source reads Core, no framework, and makes no time- or random-based IDs.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const problems = [];

const before = {
  window: globalThis.window,
  document: globalThis.document,
  customElements: globalThis.customElements,
};
const all = await import("../dist/index.js");
for (const [name, value] of Object.entries(before))
  if (globalThis[name] !== value) problems.push(`importing the package changed globalThis.${name}`);

// The families are the package's subpaths, as the generator wrote them.
const exported = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).exports;
const families = Object.keys(exported)
  .filter((path) => path !== "." && path !== "./ai" && !path.endsWith(".json"))
  .map((path) => path.slice(2));
const ai = await import("../dist/ai/index.js");
// Each family's subpath exports its one `define…()`, `motion` one for each of its two elements; its entry (the main one, or `ai` for
// `ai/…`) carries it too.
const defines = new Map();
for (const family of families) {
  const own = Object.keys(await import(`../dist/${family}.js`)).filter((name) =>
    name.startsWith("define"),
  );
  const expected = family === "motion" ? 2 : 1;
  if (own.length !== expected)
    problems.push(`./${family} exports ${own.length} define functions, not ${expected}`);
  else defines.set(family, own);
}
for (const [family, name] of [...defines].flatMap(([path, names]) =>
  names.map((each) => [path, each]),
)) {
  const entry = family.startsWith("ai/") ? ai : all;
  if (typeof entry[name] !== "function") problems.push(`its entry does not carry ${name}`);
}
if (typeof all.defineAll !== "function") problems.push("missing defineAll");
if (typeof ai.defineAllAi !== "function") problems.push("missing defineAllAi");

function sources(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "__tests__") return [];
    const path = join(folder, entry.name);
    return entry.isDirectory() ? sources(path) : entry.name.endsWith(".ts") ? [path] : [];
  });
}
let readsCore = false;
for (const file of sources(join(root, "src"))) {
  const source = readFileSync(file, "utf8");
  if (/from "@weiui\/core(\/[a-z]+)?"/.test(source)) readsCore = true;
  for (const banned of [/from "react/, /from "vue"/, /from "svelte"/, /@weiui\/(react|vue|svelte)/])
    if (banned.test(source)) problems.push(`${file} crosses into a framework: ${banned}`);
  if (/Date\.now|Math\.random|crypto\.randomUUID/.test(source))
    problems.push(`${file} makes non-deterministic IDs`);
}
if (!readsCore) problems.push("the elements do not read WeiUI Core");

if (problems.length > 0) {
  console.error(`Elements contract:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log("Elements contract: OK");
