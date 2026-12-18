// What one import costs a consumer: each entry below is a file of an app that imports one thing
// from the published package, bundled from the packed tarball with esbuild (minified, for the
// browser, frameworks left external, third-party dependencies counted: the app pays for them too).
// Each must stay within its budget in `scripts/baselines/treeshake.txt`, so a change that makes
// the library stop tree-shaking — a bundled `dist`, a module-level side effect, a top-level call
// without `/* @__PURE__ */`, a barrel that imports a heavy module for effect — fails here, and the
// message lists what the bundle retained.
//
//   node scripts/check-treeshake.mjs           compare with the budgets (after a build)
//   node scripts/check-treeshake.mjs --write   set each budget to today's size plus 5%
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { consumer, root } from "./lib/assembled.mjs";

const budgetFile = join(root, "scripts", "baselines", "treeshake.txt");
const write = process.argv.includes("--write");

/** label → [subpath of the package, the name imported from it] */
const ENTRIES = {
  "react: Button": ["react", "Button"],
  "react: Dialog": ["react", "Dialog"],
  "react: Select": ["react", "Select"],
  "react/headless: useDialog": ["react/headless", "useDialog"],
  "core: createAccordionController": ["core", "createAccordionController"],
  "icons/react: Check": ["icons/react", "Check"],
  "vue: Button": ["vue", "Button"],
  "elements/button: defineButton": ["elements/button", "defineButton"],
};
const FRAMEWORKS = ["react", "react/*", "react-dom", "react-dom/*", "vue", "svelte", "svelte/*"];

const project = consumer({ name: "treeshake", optionalPeers: false });
const esbuild = createRequire(join(project.dir, "package.json"))("esbuild");

const sizes = new Map();
/** label → the retained modules, largest first */
const retained = new Map();
for (const [label, [subpath, name]] of Object.entries(ENTRIES)) {
  const file = join(project.dir, `entry-${label.replace(/\W+/g, "-")}.js`);
  writeFileSync(
    file,
    `import { ${name} } from "${project.main.name}/${subpath}";\nexport { ${name} };\n`,
  );
  const result = await esbuild.build({
    entryPoints: [file],
    absWorkingDir: project.dir,
    bundle: true,
    minify: true,
    format: "esm",
    platform: "browser",
    define: { "process.env.NODE_ENV": '"production"' },
    external: FRAMEWORKS,
    metafile: true,
    write: false,
    logLevel: "silent",
  });
  sizes.set(label, result.outputFiles[0].contents.length);
  const [output] = Object.values(result.metafile.outputs);
  retained.set(
    label,
    Object.entries(output.inputs)
      .filter(([, input]) => input.bytesInOutput > 0)
      .sort(([, a], [, b]) => b.bytesInOutput - a.bytesInOutput)
      .map(([path, input]) => `${input.bytesInOutput} B  ${path.replace(/^.*node_modules\//, "")}`),
  );
}

const kB = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;
if (write) {
  const lines = [...sizes].map(
    ([label, bytes]) => `${label}\t${Math.ceil((bytes * 1.05) / 100) * 100}`,
  );
  writeFileSync(budgetFile, `${lines.join("\n")}\n`);
  for (const [label, bytes] of sizes) console.log(`${label}: ${kB(bytes)}`);
  console.log(`Tree-shaking budgets written for ${sizes.size} single-import entries.`);
  process.exit(0);
}

const budgets = new Map(
  (existsSync(budgetFile) ? readFileSync(budgetFile, "utf8") : "")
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t"))
    .map(([label, bytes]) => [label, Number(bytes)]),
);
const problems = [];
for (const [label, bytes] of sizes) {
  const budget = budgets.get(label);
  if (budget === undefined) problems.push(`${label}: ${kB(bytes)} minified, and no budget is set`);
  else if (bytes > budget)
    problems.push(
      `${label}: ${kB(bytes)} minified, over its budget of ${kB(budget)}; it retained:\n      ${retained.get(label).slice(0, 15).join("\n      ")}`,
    );
}
for (const label of budgets.keys())
  if (!sizes.has(label)) problems.push(`${label}: has a budget, but no entry`);

if (problems.length > 0) {
  console.error(`Tree-shaking budgets:\n  ${problems.join("\n  ")}`);
  console.error("\nIf the growth is meant, run `pnpm size:update` and commit the budget with it.");
  process.exit(1);
}
console.log(
  `Tree-shaking budgets: ${sizes.size} single-import entries within budget (${[...sizes].map(([label, bytes]) => `${label} ${kB(bytes)}`).join(", ")}).`,
);
