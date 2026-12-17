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

const families = [
  "accordion",
  "button",
  "checkbox",
  "combobox",
  "dialog",
  "menu",
  "popover",
  "select",
  "switch",
  "tabs",
  "tooltip",
];
const define = (family) => `define${family[0].toUpperCase()}${family.slice(1)}`;
for (const name of [...families.map(define), "defineAll", "defineVisual"])
  if (typeof all[name] !== "function") problems.push(`missing ${name}`);

const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
for (const family of families) {
  if (manifest.exports[`./${family}`] === undefined) problems.push(`no subpath ./${family}`);
  const own = Object.keys(await import(`../dist/${family}.js`));
  if (!own.includes(define(family))) problems.push(`./${family} does not export ${define(family)}`);
  for (const other of families)
    if (other !== family && own.includes(define(other)))
      problems.push(`./${family} also carries ${other}`);
}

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
