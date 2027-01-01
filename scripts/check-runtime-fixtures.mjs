// The fixture apps under fixtures/runtimes, built against the packed tarballs installed in a scratch
// project (scripts/lib/assembled.mjs), never against workspace links:
//
// - each runtime's fixture type-checks under `moduleResolution` `bundler` and `node16`; `.vue` and
//   `.svelte` components whole, template included, with vue-tsc and svelte-check
// - a React app importing one component bundles without the AI components, another runtime or the
//   icons (tree-shaking through `sideEffects`)
// - without the integrations' optional peers, `/react` imports and bundles, and an integration
//   subpath fails only when imported, naming the package to install
// - the CLI runs and the MCP server's tools import from their tarballs
//
// Fixture sources are written with the internal unit names; they go through the public-name step
// (`publicText`) on the way in, as the docs do, so the published name is spelled in one place.
import { spawn, spawnSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { consumer, root } from "./lib/assembled.mjs";
import { bundle, placeFixture } from "./lib/bundle.mjs";

const fixtures = join(root, "fixtures", "runtimes");
const { publicText, packageName } = await import(
  pathToFileURL(join(root, "packages", "core", "dist", "distribution.js")).href
);
const problems = [];
const report = [];

// Every fixture consumes its runtime through the package, never a path into the repository.
for (const runtime of readdirSync(fixtures, { withFileTypes: true }).filter((d) => d.isDirectory()))
  for (const file of readdirSync(join(fixtures, runtime.name))) {
    const source = publicText(readFileSync(join(fixtures, runtime.name, file), "utf8"));
    if (!source.includes(`${packageName}/${runtime.name}`))
      problems.push(`${runtime.name}/${file} does not import ${packageName}/${runtime.name}`);
    if (/from\s*["']\.\.\//.test(source)) problems.push(`${runtime.name}/${file} imports by path`);
  }

// ── type-check, as a consumer's TypeScript ─────────────────────────────────────────────────────
const full = consumer({ name: "fixtures" });
const typed = [
  await placeFixture(full, join(fixtures, "react", "main.tsx"), "react.tsx", publicText),
  await placeFixture(full, join(fixtures, "vue", "usage.ts"), "vue.ts", publicText),
  await placeFixture(full, join(fixtures, "svelte", "usage.ts"), "svelte.ts", publicText),
  await placeFixture(full, join(fixtures, "elements", "usage.ts"), "elements.ts", publicText),
];
// Single-file components, checked whole (script and template) by vue-tsc and svelte-check.
const components = {
  vue: [await placeFixture(full, join(fixtures, "vue", "main.vue"), "vue-main.vue", publicText)],
  svelte: [
    await placeFixture(
      full,
      join(fixtures, "svelte", "main.svelte"),
      "svelte-main.svelte",
      publicText,
    ),
  ],
};
// Composer already emits public specifiers. Never rewrite its output (including user text).
const {
  checkDocument,
  createDocument,
  DocumentError,
  edit,
  exportCode,
  openEditor,
  refuse,
  renderPlan,
  starter,
  templateDocument,
  templateNames,
} = await import(pathToFileURL(join(root, "packages", "composer-engine", "dist", "index.js")).href);
const targets = { react: "tsx", vue: "vue", svelte: "svelte", elements: "html" };

// A design built the way a writer builds one: through the editor's commands, each checked.
function designed(name, ...steps) {
  let state = openEditor(createDocument("en", "blank"));
  for (const step of steps)
    for (const command of step(state)) {
      const issue = refuse(state.doc, command);
      if (issue) problems.push(`Composer design ${name}: ${command.type}: ${issue.message}`);
      else state = edit(state, command);
    }
  return state.doc;
}
const insert = (component, parent, index, id, extra = {}) => [
  () => [{ type: "insert", component, at: { parent, index }, id, ...extra }],
];
const place = (id, layout) => [() => [{ type: "layout", id, layout }]];
const start = (component, parent, index) => [
  (state) => starter(state.doc, component, { parent, index }),
];
/**
 * How nodes are laid out. `free`: also by sizes and places that are only a style, which React's
 * code, written with components' props alone, refuses.
 */
const layoutSteps = (free) => [
  ...insert("Button", "root", 0, "fixed", { text: "Fixed" }),
  ...(free ? place("fixed", { width: 120 }) : []),
  ...insert("Button", "root", 1, "fill", { text: "Fill" }),
  ...place("fill", { width: "fill" }),
  ...insert("Text", "root", 2, "half", { text: "Half" }),
  ...(free ? place("half", { width: "50%" }) : []),
  ...insert("Stack", "root", 3, "pinned"),
  ...(free ? place("pinned", { height: 120 }) : []),
  ...insert("Badge", "pinned", 0, "corner", { text: "New" }),
  ...(free ? place("corner", { position: "absolute", inset: { top: 8, start: 8 }, layer: 1 }) : []),
  ...insert("Grid", "root", 4, "grid", { props: { columns: 3 } }),
  ...insert("Button", "grid", 0, "wide", { text: "Wide" }),
  ...place("wide", { span: { columns: 2 } }),
  ...insert("Button", "grid", 1, "narrow", { text: "Narrow" }),
  ...insert("Stack", "root", 5, "padded"),
  ...place("padded", { padding: 4 }),
  ...insert("Text", "padded", 0, "inner", { text: "Padded" }),
  ...start("Menu", "root", 6),
  ...insert("Menu.group", "n4", 3, "menu-group"),
  ...insert("Menu.item", "menu-group", 0, "menu-grouped", { text: "Grouped" }),
  ...(free ? place("n1", { width: 200 }) : []),
  ...start("Sidebar", "root", 7),
  // How a Stack places its children is its props: a reversed row that wraps, its rows spaced
  // apart, its items spread along the line and centred across it; a filling child on that line.
  ...insert("Stack", "root", 8, "flow", {
    props: {
      direction: "row-reverse",
      wrap: "wrap",
      gap: 2,
      rowGap: 4,
      justifyContent: "space-between",
      alignItems: "center",
    },
  }),
  ...insert("Button", "flow", 0, "flow-fill", { text: "Fill" }),
  ...place("flow-fill", { width: "fill" }),
  ...insert("Badge", "flow", 1, "flow-tag", { text: "Tag" }),
];
const reactOnly = checkDocument({
  ...createDocument("en", "blank"),
  nodes: [
    { id: "root", component: "Stack", children: ["chart", "table"] },
    {
      id: "chart",
      component: "Chart",
      props: {
        kind: "bar",
        data: [
          { month: "Jan", sales: 3, cost: 1 },
          { month: "Feb", sales: 5, cost: 2 },
        ],
        dataKeys: ["sales", "cost"],
        xKey: "month",
      },
    },
    {
      id: "table",
      component: "DataTable",
      props: {
        data: [{ name: "Ada", age: 36 }],
        columns: [{ accessorKey: "name", header: "Name" }],
      },
    },
  ],
});
const designs = [
  { name: "blank", document: createDocument("en", "blank") },
  ...templateNames.flatMap((template) =>
    ["en", "zh"].map((locale) => ({
      name: `${template}-${locale}`,
      document: templateDocument(template, locale),
    })),
  ),
  { name: "layout", document: designed("layout", ...layoutSteps(false)) },
  {
    name: "layout-free",
    document: designed("layout-free", ...layoutSteps(true)),
    without: "react",
  },
  { name: "react-only", document: reactOnly.doc ?? reactOnly.issues, only: "react" },
];
let exported = 0;
let refused = 0;
for (const { name, document, only, without } of designs) {
  const accepted = checkDocument(document);
  if (!accepted.doc) {
    problems.push(
      `Composer design ${name}: the engine does not accept it: ${JSON.stringify(accepted.issues)}`,
    );
    continue;
  }
  const plan = renderPlan(accepted.doc);
  for (const [target, extension] of Object.entries(targets)) {
    const label = `Composer ${name}/${target}`;
    if (target === without) {
      try {
        exportCode(plan, target);
        problems.push(`${label}: exported a layout no component's prop says`);
      } catch (error) {
        if (!/has no component prop that says it/.test(error.message))
          problems.push(`${label}: not the engine's refusal: ${error.message}`);
        else refused += 1;
      }
      continue;
    }
    if (only && target !== only) {
      // The runtimes without the component get the engine's refusal, not code.
      try {
        exportCode(plan, target);
        problems.push(`${label}: exported code for a React-only design`);
      } catch (error) {
        const issues = error instanceof DocumentError ? error.issues : [];
        if (issues.length === 0 || issues.some((issue) => issue.code !== "not-in-runtime"))
          problems.push(`${label}: not the engine's refusal: ${error.message}`);
        else refused += 1;
      }
      continue;
    }
    try {
      const source = exportCode(plan, target);
      const entry = join(full.dir, `composer-${name}-${target}.${extension}`);
      writeFileSync(entry, source);
      // TypeScript checks TSX directly and the Elements page's inline module; the `.vue` and
      // `.svelte` components go whole to vue-tsc and svelte-check.
      let script = entry;
      if (target === "elements") {
        const block = source.match(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/i);
        if (!block) throw new Error(`Missing script in ${entry}`);
        script = join(full.dir, `composer-${name}-${target}.ts`);
        writeFileSync(script, block[1]);
      }
      if (target in components) components[target].push(entry);
      else typed.push(script);
      await bundle(full, target === "elements" ? script : entry, {
        server: false,
        outfile: join(full.dir, "out", `composer-${name}-${target}.js`),
      });
      exported += 1;
    } catch (error) {
      problems.push(`${label}: ${error.message}`);
    }
  }
}
report.push(
  `Composer: ${designs.length} designs (blank, ${templateNames.length} templates in en and zh, layout by props and freely, new parts, React-only Chart and DataTable) x 4 runtimes: ${exported} exported, type-checked and bundled, ${refused} refused as the runtime cannot say them`,
);
// Only this TypeScript program reads env.d.ts: it follows `@wx-dev/ui/svelte`'s re-exports of
// `.svelte` files, which plain TypeScript cannot read, as `any`. vue-tsc and svelte-check below get
// tsconfigs that list their own files and never see it.
writeFileSync(join(full.dir, "env.d.ts"), 'declare module "*.svelte";\ndeclare module "*.css";\n');
for (const [mode, options] of [
  ["bundler", { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler }],
  ["node16", { module: ts.ModuleKind.Node16, moduleResolution: ts.ModuleResolutionKind.Node16 }],
]) {
  const program = ts.createProgram([...typed, join(full.dir, "env.d.ts")], {
    ...options,
    target: ts.ScriptTarget.ES2022,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    jsx: ts.JsxEmit.ReactJSX,
    types: [],
  });
  for (const d of ts.getPreEmitDiagnostics(program))
    problems.push(
      `type-check (${mode}): ${d.file ? `${d.file.fileName.split("/").pop()}: ` : ""}${ts.flattenDiagnosticMessageText(d.messageText, " ")}`,
    );
}
report.push(`type-check: ${typed.length} fixtures under bundler and node16`);

// ── type-check the components whole, template included, as a Vue or Svelte consumer does ──────
// The workspace's vue-tsc and svelte-check run in the scratch project (they bring their own
// TypeScript; `vue` and `svelte` resolve from the scratch project's links), one process per tool
// and resolution mode for all its files, the four at once. Each reads a tsconfig listing exactly
// its files, with the options of the TypeScript check above.
function toolBin(name) {
  const dir = join(root, "node_modules", name);
  const { bin } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  return join(dir, typeof bin === "string" ? bin : bin[name]);
}
function runTool(file, args) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [file, ...args], { cwd: full.dir });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => done({ status: -1, stdout, stderr: String(error) }));
    child.on("close", (status) => done({ status, stdout, stderr }));
  });
}
// tsc's `--pretty false` output: `file(line,col): error TSn: message`, continued on indented lines.
function tscDiagnostics({ stdout }) {
  const found = [];
  for (const line of stdout.split(/\r?\n/)) {
    if (line.trim() === "") continue;
    if (/^\s/.test(line) && found.length > 0) found[found.length - 1].message += ` ${line.trim()}`;
    else {
      const match = /^(.+?)\(\d+,\d+\): (?:error|warning) TS\d+: (.*)$/.exec(line);
      found.push(match ? { file: basename(match[1]), message: match[2] } : { message: line });
    }
  }
  return found;
}
// svelte-check's `--output machine-verbose`: one JSON object per diagnostic, then `COMPLETED`.
function svelteCheckDiagnostics({ stdout }) {
  const found = [];
  let completed = false;
  for (const line of stdout.split(/\r?\n/)) {
    const match = /^\d+ (\{.*\})$/.exec(line);
    if (match) {
      const d = JSON.parse(match[1]);
      found.push({
        file: basename(d.filename),
        message: `${d.type === "ERROR" ? "" : `${d.type.toLowerCase()}: `}${d.message}`,
      });
    } else if (/^\d+ COMPLETED /.test(line)) completed = true;
  }
  return completed ? found : undefined;
}
const tools = {
  "vue-tsc": {
    files: components.vue,
    bin: toolBin("vue-tsc"),
    args: (tsconfig) => ["-p", tsconfig, "--pretty", "false"],
    diagnostics: tscDiagnostics,
  },
  "svelte-check": {
    files: components.svelte,
    bin: toolBin("svelte-check"),
    args: (tsconfig) => [
      "--workspace",
      full.dir,
      "--tsconfig",
      tsconfig,
      "--output",
      "machine-verbose",
    ],
    diagnostics: svelteCheckDiagnostics,
  },
};
const resolutions = { bundler: "esnext", node16: "node16" };
const runs = [];
for (const [tool, { files, bin, args, diagnostics }] of Object.entries(tools))
  for (const [mode, module] of Object.entries(resolutions)) {
    const tsconfig = join(full.dir, `tsconfig.${tool}.${mode}.json`);
    const compilerOptions = { module, moduleResolution: mode, target: "es2022", strict: true };
    Object.assign(compilerOptions, { noEmit: true, skipLibCheck: true, types: [] });
    writeFileSync(tsconfig, `${JSON.stringify({ compilerOptions, files }, null, 2)}\n`);
    runs.push(
      runTool(bin, args(tsconfig)).then((run) => ({ tool, mode, run, found: diagnostics(run) })),
    );
  }
// A diagnostic both modes give is one line; one only a mode gives names that mode.
const seen = new Map();
for (const { tool, mode, run, found } of await Promise.all(runs)) {
  if (found === undefined || (run.status !== 0 && found.length === 0)) {
    const output = (run.stderr || run.stdout).trim().split("\n")[0];
    problems.push(`type-check (${tool}, ${mode}): did not run (exit ${run.status}): ${output}`);
    continue;
  }
  for (const { file, message } of found) {
    const key = `${tool}\0${file ? `${file}: ` : ""}${message}`;
    seen.set(key, [...(seen.get(key) ?? []), mode]);
  }
}
for (const [key, modes] of seen) {
  const [tool, line] = key.split("\0");
  const which = modes.length === Object.keys(resolutions).length ? "" : `, ${modes.join(", ")}`;
  problems.push(`type-check (${tool}${which}): ${line}`);
}
report.push(
  `type-check, templates included: ${components.vue.length} .vue with vue-tsc, ${components.svelte.length} .svelte with svelte-check (Composer's and the hand-written fixture), under bundler and node16`,
);

// ── tree-shaking: one React component pulls in nothing else ────────────────────────────────────
const shaken = await bundle(full, typed[0], {
  server: false,
  outfile: join(full.dir, "out", "react-button.js"),
  external: ["react", "react-dom", "react/jsx-runtime"],
});
const output = Object.values(shaken.metafile.outputs).find((out) => out.entryPoint);
const included = Object.entries(output.inputs)
  .filter(([, input]) => input.bytesInOutput > 0)
  .map(([path]) => path.replace(/\\/g, "/").replace(/.*node_modules\//, ""));
const forbidden = [
  [`${packageName}/core/ai/`, "Core's AI components"],
  [`${packageName}/react/ai-`, "React's AI entry"],
  [`${packageName}/vue/`, "the Vue runtime"],
  [`${packageName}/svelte/`, "the Svelte runtime"],
  [`${packageName}/elements/`, "the custom elements"],
  [`${packageName}/icons/`, "the icons"],
];
for (const [prefix, what] of forbidden)
  for (const path of included.filter((file) => file.startsWith(prefix)))
    problems.push(`tree-shaking: importing Button bundles ${what} (${path})`);
const code = readFileSync(shaken.outfile, "utf8");
for (const marker of ["PromptInput", "ToolCall", "Reasoning"])
  if (code.includes(`"${marker}"`))
    problems.push(`tree-shaking: importing Button bundles the AI component ${marker}`);
report.push(
  `tree-shaking: Button alone is ${(Buffer.byteLength(code) / 1024).toFixed(1)} kB minified (${included.length} modules)`,
);

// ── optional peers: absent, they fail only where they are needed ──────────────────────────────
const minimal = consumer({ name: "minimal", optionalPeers: false });
const probe = join(minimal.dir, "probe.mjs");
writeFileSync(
  probe,
  `const [subpath, wanted] = process.argv.slice(2);
try {
  await import(subpath);
  console.log("imported");
} catch (error) {
  console.log(String(error?.message ?? error).split("\\n")[0]);
}
`,
);
function probeImport(subpath) {
  const run = spawnSync(process.execPath, [probe, subpath], { cwd: minimal.dir, encoding: "utf8" });
  return (run.stdout + run.stderr).trim();
}
const core = probeImport(`${packageName}/react`);
if (core !== "imported")
  problems.push(`without the integrations' peers, ${packageName}/react fails: ${core}`);
for (const [subpath, peers] of Object.entries(minimal.main.integrations ?? {})) {
  const message = probeImport(`${packageName}/${subpath}`);
  if (message === "imported")
    problems.push(`${packageName}/${subpath} imports without ${peers.join(", ")}`);
  else if (!peers.some((peer) => message.includes(peer)))
    problems.push(`${packageName}/${subpath} fails without its peers, not naming one: ${message}`);
  else report.push(`without its peers, ${subpath} fails with: ${message.slice(0, 110)}`);
}
try {
  await bundle(
    minimal,
    await placeFixture(minimal, join(fixtures, "react", "main.tsx"), "react.tsx", publicText),
    {
      server: false,
      outfile: join(minimal.dir, "out", "react.js"),
      external: ["react", "react-dom", "react/jsx-runtime"],
    },
  );
} catch (error) {
  problems.push(`without the integrations' peers, a React app does not bundle: ${error.message}`);
}

// ── companions: the CLI runs, the MCP server's tools import ────────────────────────────────────
const tooling = consumer({ name: "tooling", companions: true });
for (const pkg of tooling.packages.filter((item) => item.role !== "main")) {
  const manifest = JSON.parse(
    readFileSync(join(tooling.nodeModules, pkg.name, "package.json"), "utf8"),
  );
  if (pkg.role === "cli") {
    const [command, bin] = Object.entries(manifest.bin)[0];
    const run = spawnSync(process.execPath, [join(tooling.nodeModules, pkg.name, bin), "--help"], {
      cwd: tooling.dir,
      encoding: "utf8",
    });
    if (run.status !== 0)
      problems.push(
        `${pkg.name}: \`${command} --help\` fails: ${(run.stderr || run.stdout).trim().split("\n")[0]}`,
      );
    else report.push(`${pkg.name}: \`${command} --help\` runs`);
  } else {
    const subpaths = Object.keys(manifest.exports ?? {}).filter((key) => key !== ".");
    for (const subpath of subpaths) {
      const run = spawnSync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          `await import(${JSON.stringify(`${pkg.name}${subpath.slice(1)}`)});`,
        ],
        { cwd: tooling.dir, encoding: "utf8" },
      );
      if (run.status !== 0)
        problems.push(
          `${pkg.name}${subpath.slice(1)} does not import: ${run.stderr.trim().split("\n")[0]}`,
        );
    }
    report.push(`${pkg.name}: ${subpaths.length} subpaths import`);
  }
}

for (const line of report) console.log(line);
if (problems.length > 0) {
  console.error(`\nRuntime consumption fixtures:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log("Runtime consumption fixtures: OK");
