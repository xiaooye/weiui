import { spawnSync } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import postcssImport from "postcss-import";
import postcssNesting from "postcss-nesting";
import spread from "./spread.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SRC = path.join(ROOT, "src");
const DIST = path.join(ROOT, "dist");
const INDEX = path.join(SRC, "index.css");
const MANIFEST_SCHEMA = "weiui_css_bundle_manifest_v1";

const indexSource = await readFile(INDEX, "utf8");
const layerMatch = indexSource.match(/@layer\s+([^;]+);/);
if (!layerMatch) throw new Error("src/index.css must declare canonical @layer order");
const layerOrder = layerMatch[1].split(",").map((value) => value.trim());
const layerDeclaration = `@layer ${layerOrder.join(", ")};`;
const imports = [...indexSource.matchAll(/@import\s+["']\.\/([^"']+)["'];/g)].map(
  (match) => match[1],
);
if (imports.length === 0) throw new Error("src/index.css must import at least one CSS fragment");

const elementIds = imports
  .filter((relative) => relative.startsWith("elements/") && relative.endsWith(".css"))
  .map((relative) => path.basename(relative, ".css"))
  .sort((a, b) => b.length - a.length || a.localeCompare(b));
// What each component renders that its own stylesheet does not name: a button's spinner, a date
// picker's calendar. `pnpm check:contract --write` reads it from the blueprints.
const rendered = JSON.parse(await readFile(path.join(SRC, "requires.generated.json"), "utf8"));

function classify(relative) {
  if (relative === "reset.css" || relative === "base.css" || relative === "runtime-contract.css")
    return "foundation";
  if (relative.startsWith("a11y/")) return "a11y";
  if (relative.startsWith("elements/")) return "elements";
  if (relative.startsWith("utilities/")) return "utilities";
  throw new Error(`unclassified CSS fragment in src/index.css: ${relative}`);
}

/** The element fragment a class belongs to, by its name. */
const elementOf = (className) =>
  elementIds.find((id) => className === id || className.startsWith(`${id}-`));

/**
 * What a fragment needs beside it: what its component renders, and what it styles inside its own
 * (a group its buttons). A place it adjusts itself to (`.wui-dialog__content > .wui-scroll-area`)
 * and one of several things it may hold (`:is(img, .wui-image)`) are chosen by whoever uses them.
 */
function inferElementDependencies(css, ownId) {
  const refs = new Set(rendered[ownId]?.elements);
  postcss.parse(css).walkRules((rule) => {
    for (const each of rule.selectors) {
      let selector = each;
      for (let before = ""; before !== selector; ) {
        before = selector;
        selector = selector.replace(/:[\w-]+\([^()]*\)/g, "");
      }
      const targets = Array.from(selector.matchAll(/\.wui-([a-z0-9-]+)/g), (match) =>
        elementOf(match[1]),
      );
      for (const target of targets.slice(targets.indexOf(ownId) + 1))
        if (target && target !== ownId) refs.add(target);
    }
  });
  return [...refs].sort((a, b) => a.localeCompare(b));
}

async function compile(sourcePath, outputPath) {
  const source = await readFile(sourcePath, "utf8");
  const result = await postcss([postcssImport(), postcssNesting(), spread()]).process(source, {
    from: sourcePath,
    to: outputPath,
    map: false,
  });
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, result.css, "utf8");
  return result.css;
}

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
await compile(INDEX, path.join(DIST, "weiui.css"));
// The extensionless CSS import cannot use a bundler's "*.css" declaration.
// Give TypeScript a module with no value exports, leaving the runtime target as CSS.
await writeFile(path.join(DIST, "style.d.ts"), "export {};\n", "utf8");

const fragments = [];
for (let order = 0; order < imports.length; order += 1) {
  const relative = imports[order];
  const sourcePath = path.join(SRC, relative);
  const outputPath = path.join(DIST, relative);
  const css = await compile(sourcePath, outputPath);
  const category = classify(relative);
  const id = path.basename(relative, ".css");
  fragments.push({
    id,
    category,
    path: relative,
    order,
    requires: category === "elements" ? inferElementDependencies(css, id) : [],
    requires_a11y: category === "elements" ? (rendered[id]?.a11y ?? []) : [],
  });
}

// The AI components' bundle, apart from weiui.css and its manifest (an app without them pays
// nothing): src/ai.css and each fragment it imports, built beside the others.
const AI = path.join(SRC, "ai.css");
const aiImports = [
  ...(await readFile(AI, "utf8")).matchAll(/@import\s+["']\.\/([^"']+)["'];/g),
].map((match) => match[1]);
await compile(AI, path.join(DIST, "ai.css"));
for (const relative of aiImports) {
  if (!relative.startsWith("elements/ai-"))
    throw new Error(`src/ai.css may import only elements/ai-*.css: ${relative}`);
  await compile(path.join(SRC, relative), path.join(DIST, relative));
}

// What the lit depth of a theme adds, loaded after weiui.css: only a page with such a theme pays.
await compile(path.join(SRC, "lit.css"), path.join(DIST, "lit.css"));
await compile(path.join(SRC, "folio.css"), path.join(DIST, "folio.css"));

const manifest = {
  schema: MANIFEST_SCHEMA,
  layer_order: layerOrder,
  layer_declaration: layerDeclaration,
  full_bundle: "weiui.css",
  fragments,
};
await writeFile(
  path.join(DIST, "bundle-manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
  "utf8",
);

await writeFile(
  path.join(DIST, "config.mjs"),
  await readFile(path.join(HERE, "config.mjs"), "utf8"),
  "utf8",
);
await writeFile(
  path.join(DIST, "config-cli.mjs"),
  await readFile(path.join(HERE, "config-cli.mjs"), "utf8"),
  "utf8",
);

// The package's own binary, not the package manager's shim: on Windows the shim is a .cmd, which Node does not
// spawn without a shell.
const lightning = path.join(
  path.dirname(createRequire(import.meta.url).resolve("lightningcss-cli/package.json")),
  process.platform === "win32" ? "lightningcss.exe" : "lightningcss",
);
for (const name of ["weiui", "lit", "folio"]) {
  const minify = spawnSync(
    lightning,
    ["--minify", path.join(DIST, `${name}.css`), "-o", path.join(DIST, `${name}.min.css`)],
    {
      stdio: "inherit",
    },
  );
  if (minify.status !== 0) {
    throw new Error(`lightningcss failed: ${minify.error?.message ?? `status ${minify.status}`}`);
  }
}

console.log(
  JSON.stringify({
    schema: MANIFEST_SCHEMA,
    fragments: fragments.length,
    elements: elementIds.length,
    ai: aiImports.length,
  }),
);
