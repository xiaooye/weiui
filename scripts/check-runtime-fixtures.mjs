// The fixture apps under fixtures/runtimes, built against the packed tarballs installed in a scratch
// project (scripts/lib/assembled.mjs), never against workspace links:
//
// - each runtime's fixture type-checks under `moduleResolution` `bundler` and `node16`
// - a React app importing one component bundles without the AI components, another runtime or the
//   icons (tree-shaking through `sideEffects`)
// - without the integrations' optional peers, `/react` imports and bundles, and an integration
//   subpath fails only when imported, naming the package to install
// - the CLI runs and the MCP server's tools import from their tarballs
//
// Fixture sources are written with the internal unit names; they go through the public-name step
// (`publicText`) on the way in, as the docs do, so the published name is spelled in one place.
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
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
// Composer already emits public specifiers. Never rewrite its output (including user text).
const { createDocument, renderPlan, exportCode } = await import(
  pathToFileURL(join(root, "packages", "composer-engine", "dist", "index.js")).href
);
const plan = renderPlan(createDocument("en"));
for (const [target, extension] of Object.entries({
  react: "tsx",
  vue: "vue",
  svelte: "svelte",
  elements: "html",
})) {
  const source = exportCode(plan, target);
  const entry = join(full.dir, `composer-${target}.${extension}`);
  writeFileSync(entry, source);
  // TypeScript can check TSX directly and the script blocks, but not template bindings.
  let script = entry;
  if (target !== "react") {
    const block = source.match(/<script\b[^>]*>([\s\S]*?)<\/script>/);
    if (!block) throw new Error(`Missing script in ${entry}`);
    script = join(full.dir, `composer-${target}.ts`);
    writeFileSync(script, block[1]);
  }
  typed.push(script);
  await bundle(full, target === "elements" ? script : entry, {
    server: false,
    outfile: join(full.dir, "out", `composer-${target}.js`),
  });
}
report.push("Composer: bundled React TSX, Vue SFC, Svelte component and Elements module");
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
