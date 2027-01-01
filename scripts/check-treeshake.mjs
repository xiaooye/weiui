// What one import costs a consumer: each entry below is a file of an app that imports one thing
// from the published package, bundled from the packed tarball with esbuild (minified, for the
// browser, frameworks left external, third-party dependencies counted: the app pays for them too).
// Each must stay within its budget in `scripts/baselines/treeshake.txt`, so a change that makes
// the library stop tree-shaking — a bundled `dist`, a module-level side effect, a top-level call
// without `/* @__PURE__ */`, a barrel that imports a heavy module for effect — fails here, and the
// message lists what the bundle retained.
//
// The size compared with the budget is the bundle as the bundler wrote it (`bytes`). A framework
// stays outside the bundle, and esbuild keeps an `import { a, b, c } from "vue"` whole when one of
// its names is used; `--json` also gives the size without the names nothing uses
// (`bytesWithoutUnusedImports`), for reference only: it decides nothing.
//
// A Button sample must also hold no other component's strings (`FOREIGN_STRINGS`): each
// component brings its own group of the strings table, and nothing may tie them together again.
//
//   node scripts/check-treeshake.mjs           compare with the budgets (after a build)
//   node scripts/check-treeshake.mjs --json    the same, as one JSON document on stdout: every
//                                              sample's bytes, budget and retained modules
//   node scripts/check-treeshake.mjs --write   lower each budget to today's size plus 3%; a sample
//                                              over its budget is refused (budgets only go down)
//   node scripts/check-treeshake.mjs --write --raise   a meant growth: also raise budgets
//
// The table of both getting-started pages (apps/docs, English and Chinese) repeats eight of the
// budgets: one that changes here changes there, in the same commit.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** The parts a working dialog is written with. */
const DIALOG = ["Dialog", "DialogTrigger", "DialogContent", "DialogTitle", "DialogClose"];
/** The parts a working select is written with. */
const SELECT = ["Select", "SelectTrigger", "SelectContent", "SelectItem"];

/**
 * label → [subpath of the package, the name or names imported from it]: a Button, a Dialog and a
 * Select per runtime. A compound component is measured twice: its root alone (what the import of
 * one name costs, and whether its parts fall away), and with the parts it is used with (`+
 * parts`: what a working one costs). An element's `define…` registers its whole family.
 */
export const ENTRIES = {
  "react: Button": ["react", "Button"],
  "react: Dialog": ["react", "Dialog"],
  "react: Dialog + parts": ["react", DIALOG],
  "react: Select": ["react", "Select"],
  "react: Select + parts": ["react", SELECT],
  "react/headless: useDialog": ["react/headless", "useDialog"],
  "core: createAccordionController": ["core", "createAccordionController"],
  "icons/react: Check": ["icons/react", "Check"],
  "vue: Button": ["vue", "Button"],
  "vue: Dialog": ["vue", "Dialog"],
  "vue: Dialog + parts": ["vue", DIALOG],
  "vue: Select": ["vue", "Select"],
  "vue: Select + parts": ["vue", SELECT],
  "svelte: Button": ["svelte", "Button"],
  "svelte: Dialog": ["svelte", "Dialog"],
  "svelte: Dialog + parts": ["svelte", DIALOG],
  "svelte: Select": ["svelte", "Select"],
  "svelte: Select + parts": ["svelte", SELECT],
  "elements/button: defineButton": ["elements/button", "defineButton"],
  "elements/dialog: defineDialog": ["elements/dialog", "defineDialog"],
  "elements/select: defineSelect": ["elements/select", "defineSelect"],
  // A visual element: none of the interactive elements' runtime (`runtime/visual.ts` alone).
  "elements/card: defineCard": ["elements/card", "defineCard"],
  "elements/heading: defineHeading": ["elements/heading", "defineHeading"],
  "elements/spinner: defineSpinner": ["elements/spinner", "defineSpinner"],
};

/**
 * Text of other components' groups of the strings table (CommandPalette's, DataTable's, the AI
 * group's): a sample whose name is Button (or `defineButton`) must not hold any of it.
 */
export const FOREIGN_STRINGS = ["Type a command or search", "Rows per page", "Jump to latest"];

/** Whether a sample is held to `FOREIGN_STRINGS`: the Button of each runtime. */
export const holdsOwnStringsOnly = (name) =>
  typeof name === "string" && /^(?:define)?Button$/.test(name);

/** The strings of `FOREIGN_STRINGS` that `code` holds. */
export function foreignStrings(code) {
  return FOREIGN_STRINGS.filter((text) => code.includes(text));
}

const FRAMEWORKS = ["react", "react/*", "react-dom", "react-dom/*", "vue", "svelte", "svelte/*"];

/** The consumer file of one sample: one import (of one name, or of a component's parts), used. */
export function entrySource(packageName, subpath, name) {
  const names = [name].flat().join(", ");
  return `import { ${names} } from "${packageName}/${subpath}";\nexport { ${names} };\n`;
}

/** A bundled path as a reader names it: from the package name on, with forward slashes. */
export function modulePath(path) {
  return path.replace(/\\/g, "/").replace(/^.*node_modules\//, "");
}

const NAMED_IMPORT = /import\{([^}]*)\}from"([^"]+)";/g;
const BARE_IMPORT = /import"([^"]+)";/g;

/** Minified code with every `import{a,b}from"x";` as one statement a name. */
export function splitImports(code) {
  return code.replace(NAMED_IMPORT, (_, names, from) =>
    names
      .split(",")
      .filter(Boolean)
      .map((name) => `import{${name}}from"${from}";`)
      .join(""),
  );
}

/**
 * Minified code with its named imports gathered, one statement a module, at its start, and its
 * imports for effect (`import"x";`) replaced by `effects`: the ones the code had before a bundler
 * turned its unused named imports into them.
 */
export function mergeImports(code, effects = []) {
  const names = new Map();
  const body = code
    .replace(NAMED_IMPORT, (_, name, from) => {
      names.set(from, [...(names.get(from) ?? []), name]);
      return "";
    })
    .replace(BARE_IMPORT, "");
  const head = [
    ...effects.map((from) => `import"${from}";`),
    ...[...names].map(([from, list]) => `import{${list.join(",")}}from"${from}";`),
  ];
  return `${head.join("")}${body}`;
}

/**
 * A minified bundle without the names it imports from outside and never uses: esbuild decides
 * which (each name bundled again as a statement of its own, the unused ones fall away).
 */
export async function withoutUnusedImports(esbuild, code, resolveDir) {
  const effects = [...code.matchAll(BARE_IMPORT)].map(([, from]) => from);
  const result = await esbuild.build({
    stdin: { contents: splitImports(code), resolveDir, loader: "js" },
    bundle: true,
    minify: true,
    format: "esm",
    platform: "browser",
    plugins: [
      {
        name: "outside",
        setup(build) {
          build.onResolve({ filter: /.*/ }, (args) =>
            args.kind === "entry-point" ? undefined : { path: args.path, external: true },
          );
        },
      },
    ],
    write: false,
    logLevel: "silent",
  });
  return mergeImports(result.outputFiles[0].text, effects);
}

/** What an esbuild output retained, largest first: `[{ path, bytes }]`, modules of no bytes left out. */
export function retainedModules(output) {
  return Object.entries(output.inputs)
    .filter(([, input]) => input.bytesInOutput > 0)
    .map(([path, input]) => ({ path: modulePath(path), bytes: input.bytesInOutput }))
    .sort((a, b) => b.bytes - a.bytes || a.path.localeCompare(b.path));
}

/**
 * What decides a sample's floor, where one was worked out: written into the budget file as a
 * `#` line above the sample's budget, so that whoever reads the number reads why it is not lower.
 */
export const NOTES = {
  "vue: Button":
    "floor: the loading announcement (core/live, 1.7 kB, and core/toast-host, 1.0 kB, for one in an open modal), asChild, the Spinner it renders, and core/rooms (0.8 kB) for a size by the room it stands in",
  "react: Dialog + parts":
    "floor: core/layer without placement (6.2 kB), core/overlay (5.1 kB), core/press for one a finger pulls away (2.6 kB), core/app-shell-dock for one that leaves the player in reach (2.4 kB), core/toast-host (1.1 kB), the headless prop merging (2.2 kB)",
  "elements/button: defineButton":
    "floor: the shared element runtime (element, render, patch: 14.4 kB, a recorded decision), core/live and core/toast-host (2.7 kB), and core/rooms (0.8 kB) for a size by the room it stands in",
};

/** The budget file as text: a `label<TAB>bytes` line per budget, each note above its own. */
export function printBudgets(budgets, notes = NOTES) {
  return `${[...budgets]
    .map(([label, bytes]) => `${notes[label] ? `# ${notes[label]}\n` : ""}${label}\t${bytes}`)
    .join("\n")}\n`;
}

/** The budget file's lines (`label<TAB>bytes`) as a map; a line that starts with `#` is a note. */
export function parseBudgets(text) {
  return new Map(
    text
      .split(/\r?\n/)
      .filter((line) => line !== "" && !line.startsWith("#"))
      .map((line) => line.split("\t"))
      .map(([label, bytes]) => [label, Number(bytes)]),
  );
}

export const kB = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;

/** Today's size as a budget: plus 3%, to the next hundred bytes. */
export const budgetFor = (bytes) => Math.ceil((bytes * 1.03) / 100) * 100;

/**
 * The samples against the budgets: each sample with its budget and whether it is within it, and
 * the problems as sentences (over budget, no budget, a budget without a sample).
 */
export function compare(samples, budgets) {
  const problems = [];
  const judged = samples.map((sample) => {
    const budget = budgets.get(sample.label);
    if (budget === undefined)
      problems.push(`${sample.label}: ${kB(sample.bytes)} minified, and no budget is set`);
    else if (sample.bytes > budget)
      problems.push(
        `${sample.label}: ${kB(sample.bytes)} minified, over its budget of ${kB(budget)}; it retained:\n      ${sample.modules
          .slice(0, 15)
          .map((module) => `${module.bytes} B  ${module.path}`)
          .join("\n      ")}`,
      );
    if ((sample.foreignStrings ?? []).length > 0)
      problems.push(
        `${sample.label}: holds another component's strings (${sample.foreignStrings.map((text) => JSON.stringify(text)).join(", ")}): a component brings only its own group of the strings table`,
      );
    return {
      ...sample,
      budget: budget ?? null,
      withinBudget: budget !== undefined && sample.bytes <= budget,
    };
  });
  for (const label of budgets.keys())
    if (!samples.some((sample) => sample.label === label))
      problems.push(`${label}: has a budget, but no entry`);
  return { samples: judged, problems };
}

/**
 * The budgets `--write` gives: today's size plus 3%, never above the budget a sample already has.
 * `refused`: the samples over their budget, which keep it unless `raise`.
 */
export function nextBudgets(samples, budgets, { raise = false } = {}) {
  const next = new Map();
  const refused = [];
  for (const { label, bytes } of samples) {
    const current = budgets.get(label);
    const wanted = budgetFor(bytes);
    if (current === undefined || raise) next.set(label, wanted);
    else {
      if (bytes > current) refused.push(label);
      next.set(label, Math.min(current, wanted));
    }
  }
  return { budgets: next, refused };
}

/** The framework compilers a consumer's bundler runs: here Svelte's, for its `.svelte` sources. */
function svelteFiles(load) {
  return {
    name: "svelte",
    setup(build) {
      build.onLoad({ filter: /\.svelte(?:\.js)?$/ }, async (args) => {
        const compiler = await load("svelte/compiler");
        const source = readFileSync(args.path, "utf8");
        const result = args.path.endsWith(".svelte")
          ? compiler.compile(source, { filename: args.path, generate: "client", css: "external" })
          : compiler.compileModule(source, { filename: args.path, generate: "client" });
        return { contents: result.js.code, loader: "js", resolveDir: join(args.path, "..") };
      });
    },
  };
}

/** Bundles every entry from the packed tarball: `[{ label, subpath, name, bytes, modules }]`. */
export async function measure(entries = ENTRIES) {
  const { consumer } = await import("./lib/assembled.mjs");
  const { tools } = await import("./lib/bundle.mjs");
  const project = consumer({ name: "treeshake", optionalPeers: false });
  const { esbuild, load } = await tools(project);
  const samples = [];
  for (const [label, [subpath, name]] of Object.entries(entries)) {
    const file = join(project.dir, `entry-${label.replace(/\W+/g, "-")}.js`);
    writeFileSync(file, entrySource(project.main.name, subpath, name));
    const result = await esbuild.build({
      entryPoints: [file],
      absWorkingDir: project.dir,
      bundle: true,
      minify: true,
      format: "esm",
      platform: "browser",
      define: { "process.env.NODE_ENV": '"production"' },
      external: FRAMEWORKS,
      plugins: [svelteFiles(load)],
      metafile: true,
      write: false,
      logLevel: "silent",
    });
    const [output] = Object.values(result.metafile.outputs);
    const bundled = result.outputFiles[0];
    const used = await withoutUnusedImports(esbuild, bundled.text, project.dir);
    samples.push({
      label,
      subpath,
      names: [name].flat(),
      bytes: bundled.contents.length,
      bytesWithoutUnusedImports: Buffer.byteLength(used),
      foreignStrings: holdsOwnStringsOnly(name) ? foreignStrings(bundled.text) : [],
      modules: retainedModules(output),
    });
  }
  return samples;
}

async function main(argv) {
  const { root } = await import("./lib/assembled.mjs");
  const budgetFile = join(root, "scripts", "baselines", "treeshake.txt");
  const budgets = parseBudgets(existsSync(budgetFile) ? readFileSync(budgetFile, "utf8") : "");
  const samples = await measure();

  if (argv.includes("--write")) {
    const next = nextBudgets(samples, budgets, { raise: argv.includes("--raise") });
    writeFileSync(budgetFile, printBudgets(next.budgets));
    for (const { label, bytes } of samples) console.log(`${label}: ${kB(bytes)}`);
    if (next.refused.length > 0) {
      console.error(
        `Budgets only go down: ${next.refused.join(", ")} grew past its budget, which is kept. If the growth is meant, add --raise.`,
      );
      return 1;
    }
    console.log(`Tree-shaking budgets written for ${samples.length} single-import entries.`);
    return 0;
  }

  const result = compare(samples, budgets);
  if (argv.includes("--json")) {
    console.log(
      JSON.stringify(
        {
          unit: "bytes, minified",
          bytes: "the bundle as esbuild wrote it: what the budget is compared with",
          bytesWithoutUnusedImports:
            "for reference, decides nothing: without the framework names a module imports and the sample never uses",
          ...result,
        },
        null,
        2,
      ),
    );
    return result.problems.length > 0 ? 1 : 0;
  }
  if (result.problems.length > 0) {
    console.error(`Tree-shaking budgets:\n  ${result.problems.join("\n  ")}`);
    console.error(
      "\nIf the growth is meant, run `node scripts/check-treeshake.mjs --write --raise` and commit the budget with it, and with the table of both getting-started pages where it is listed.",
    );
    return 1;
  }
  console.log(
    `Tree-shaking budgets: ${samples.length} single-import entries within budget (${samples.map(({ label, bytes }) => `${label} ${kB(bytes)}`).join(", ")}).`,
  );
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exit(await main(process.argv.slice(2)));
