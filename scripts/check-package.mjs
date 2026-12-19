// What gets published, checked from the packed tarballs (after the build):
//
// - the public name is set in one place: `packages/ui/package.json`; Core's copy agrees with it
// - no file imports an internal `@weiui/…` unit, and the UI package does not mention one at all
// - every export and bin target is in the tarball, every relative import resolves inside it, every
//   other import is a declared dependency or peer (or a subpath the companion's package exports)
// - every subpath's types resolve for a consumer under `moduleResolution` `bundler` and `node16`,
//   and type-check there
// - the file list matches the allow-list in `scripts/baselines/package-files.txt`
//
//   node scripts/check-package.mjs          check
//   node scripts/check-package.mjs --sync   copy packages/ui/package.json's name into Core
import { readFileSync, writeFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { join, posix } from "node:path";
import ts from "typescript";
import { consumer, root, unpacked } from "./lib/assembled.mjs";

const template = JSON.parse(readFileSync(join(root, "packages", "ui", "package.json"), "utf8"));
const distributionSource = join(root, "packages", "core", "src", "distribution.ts");
const NAME_LINE = /^export const packageName = "([^"]*)";$/m;

if (process.argv.includes("--sync")) {
  const source = readFileSync(distributionSource, "utf8");
  writeFileSync(
    distributionSource,
    source.replace(NAME_LINE, `export const packageName = "${template.name}";`),
  );
  console.log(`packages/core/src/distribution.ts: packageName is ${template.name}; rebuild Core.`);
  process.exit(0);
}

const problems = [];
const notes = [];
const coreName = NAME_LINE.exec(readFileSync(distributionSource, "utf8"))?.[1];
if (coreName !== template.name)
  problems.push(
    `the public name: packages/ui/package.json says ${template.name}, packages/core/src/distribution.ts says ${coreName} — run \`pnpm package:sync\``,
  );

// ── allow-list ───────────────────────────────────────────────────────────────────────────────
/** `[role]` sections of glob patterns: `*` within a folder, `**` across folders, `{a,b}`. */
function allowList() {
  const sections = new Map();
  let current;
  for (const raw of readFileSync(join(root, "scripts", "baselines", "package-files.txt"), "utf8")
    .split("\n")
    .map((line) => line.trim())) {
    if (raw === "" || raw.startsWith("#")) continue;
    const section = /^\[(.+)\]$/.exec(raw);
    if (section) {
      current = section[1];
      sections.set(current, []);
    } else sections.get(current)?.push(raw);
  }
  return sections;
}
function globToRegExp(glob) {
  let out = "";
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i];
    if (char === "*" && glob[i + 1] === "*") {
      out += glob[i + 2] === "/" ? "(?:.*/)?" : ".*";
      i += glob[i + 2] === "/" ? 2 : 1;
    } else if (char === "*") out += "[^/]*";
    else if (char === "{") out += "(?:";
    else if (char === "}") out += ")";
    else if (char === "," && out.lastIndexOf("(?:") > out.lastIndexOf(")")) out += "|";
    else out += char.replace(/[.+?^$()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${out}$`);
}

// ── imports in published code ─────────────────────────────────────────────────────────────────
const SPECIFIER = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|<reference\s+path=)(["'])([^"'\n]+)\2/g;
const NOT_A_SPECIFIER = /[\s${},[\]]/;
const CODE = /\.(?:m?js|d\.ts|svelte)$/;
const builtins = new Set(builtinModules);
const packageOf = (specifier) =>
  specifier
    .split("/")
    .slice(0, specifier.startsWith("@") ? 2 : 1)
    .join("/");

function exportTargets(value, into = []) {
  if (typeof value === "string") into.push(value);
  else if (value && typeof value === "object")
    for (const inner of Object.values(value)) exportTargets(inner, into);
  return into;
}

const packages = unpacked("package");
const sections = allowList();
const exportsOf = new Map(packages.map((pkg) => [pkg.name, pkg.manifest.exports ?? {}]));
const summary = [];
for (const pkg of packages) {
  const files = new Map(
    pkg.packedFiles.map((path) => [path, readFileSync(join(pkg.root, path), "utf8")]),
  );
  const label = pkg.name;

  // the allow-list
  const patterns = sections.get(pkg.role);
  if (patterns === undefined) problems.push(`${label}: no [${pkg.role}] section in the allow-list`);
  else {
    const compiled = patterns.map((glob) => ({ glob, re: globToRegExp(glob), used: false }));
    for (const path of files.keys()) {
      const match = compiled.find((pattern) => pattern.re.test(path));
      if (match) match.used = true;
      else problems.push(`${label}: ${path} is not in the allow-list`);
    }
    for (const pattern of compiled)
      if (!pattern.used)
        problems.push(`${label}: allow-list pattern ${pattern.glob} matches nothing`);
  }

  // export and bin targets
  for (const [key, value] of Object.entries(pkg.manifest.exports ?? {}))
    for (const target of exportTargets(value)) {
      const path = target.replace(/^\.\//, "");
      if (path.includes("*")) {
        const re = globToRegExp(path);
        if (![...files.keys()].some((file) => re.test(file)))
          problems.push(`${label}: export ${key} → ${target} matches no file`);
      } else if (!files.has(path)) problems.push(`${label}: export ${key} → ${target} is missing`);
    }
  for (const [command, target] of Object.entries(pkg.manifest.bin ?? {}))
    if (!files.has(target.replace(/^\.\//, "")))
      problems.push(`${label}: bin ${command} → ${target} is missing`);

  // imports
  const declared = new Set([
    ...Object.keys(pkg.manifest.dependencies ?? {}),
    ...Object.keys(pkg.manifest.peerDependencies ?? {}),
  ]);
  let mentions = 0;
  const mentionFiles = new Set();
  for (const [path, text] of files) {
    if (CODE.test(path))
      for (const match of text.matchAll(SPECIFIER)) {
        const specifier = match[3];
        if (NOT_A_SPECIFIER.test(specifier)) continue;
        if (specifier.startsWith("@weiui/")) {
          problems.push(`${label}: ${path} imports ${specifier}`);
          continue;
        }
        if (specifier.startsWith(".")) {
          const base = posix.join(posix.dirname(path), specifier);
          const candidates = path.endsWith(".d.ts")
            ? [base.replace(/\.m?js$/, ".d.ts"), base, `${base}.d.ts`, `${base}/index.d.ts`]
            : [base, `${base}.js`, `${base}/index.js`];
          if (!candidates.some((candidate) => files.has(candidate)))
            problems.push(`${label}: ${path} imports ${specifier}, which is not in the tarball`);
          continue;
        }
        if (specifier.startsWith("node:") || builtins.has(packageOf(specifier))) continue;
        const name = packageOf(specifier);
        if (!declared.has(name) && !(path.endsWith(".d.ts") && name.startsWith("@types/"))) {
          problems.push(`${label}: ${path} imports ${specifier}, not a declared dependency`);
          continue;
        }
        const exports = exportsOf.get(name);
        if (exports !== undefined) {
          const subpath = `.${specifier.slice(name.length)}`;
          if (exports[subpath] === undefined)
            problems.push(`${label}: ${path} imports ${specifier}, which ${name} does not export`);
        }
      }
    const found = text.match(/@weiui\/[a-z]/g)?.length ?? 0;
    if (found > 0) {
      mentions += found;
      mentionFiles.add(path.split("/").slice(0, 2).join("/"));
    }
  }
  if (pkg.role === "main" && mentions > 0)
    problems.push(
      `${label}: ${mentions} mentions of an internal @weiui/ name in ${[...mentionFiles].join(", ")}`,
    );
  else if (mentions > 0)
    notes.push(
      `${label}: ${mentions} mentions of an internal @weiui/ name left in prose or data (${[...mentionFiles].slice(0, 4).join(", ")}${mentionFiles.size > 4 ? ", …" : ""})`,
    );
  summary.push(
    `${label}@${pkg.version}: ${files.size} files, ${(pkg.size / 1000).toFixed(1)} kB packed, ${(pkg.unpackedSize / 1000).toFixed(1)} kB unpacked`,
  );
}

// ── types, as a consumer resolves them ─────────────────────────────────────────────────────────
// Every typed subpath must resolve in both modes, and type-check there: in the UI package and in
// a companion (the CLI, the MCP server) alike — a declaration that is not a module, or that names
// what the consumer cannot resolve, is what a user of that subpath gets.
const project = consumer({ name: "types", companions: true });
writeFileSync(join(project.dir, "svelte-env.d.ts"), 'declare module "*.svelte";\n');
let typedCount = 0;
for (const pkg of project.packages) {
  const typed = [];
  for (const [key, value] of Object.entries(exportsOf.get(pkg.name))) {
    if (key.includes("*") || !exportTargets(value).some((target) => target.endsWith(".d.ts")))
      continue;
    typed.push(`${pkg.name}${key.slice(1)}`);
  }
  typedCount += typed.length;
  const usage = join(project.dir, `uses-${pkg.role}.ts`);
  writeFileSync(
    usage,
    `${typed.map((specifier, i) => `import type * as m${i} from "${specifier}";`).join("\n")}\nexport type All = [${typed.map((_, i) => `typeof m${i}`).join(", ")}];\n`,
  );
  for (const [mode, options] of [
    [
      "bundler",
      { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler },
    ],
    ["node16", { module: ts.ModuleKind.Node16, moduleResolution: ts.ModuleResolutionKind.Node16 }],
  ]) {
    const compilerOptions = {
      ...options,
      target: ts.ScriptTarget.ES2022,
      strict: true,
      noEmit: true,
      skipLibCheck: false,
      jsx: ts.JsxEmit.ReactJSX,
      types: [],
    };
    for (const specifier of typed) {
      const resolved = ts.resolveModuleName(
        specifier,
        usage,
        compilerOptions,
        ts.sys,
      ).resolvedModule;
      if (resolved === undefined || !/\.d\.[cm]?ts$/.test(resolved.resolvedFileName))
        problems.push(`types (${mode}): ${specifier} does not resolve to a declaration file`);
    }
    const program = ts.createProgram(
      [usage, join(project.dir, "svelte-env.d.ts")],
      compilerOptions,
    );
    const ours = ts
      .getPreEmitDiagnostics(program)
      .filter(
        (d) =>
          d.file === undefined ||
          d.file.fileName === usage.replace(/\\/g, "/") ||
          d.file.fileName.includes(`/node_modules/${pkg.name}/`),
      );
    for (const d of ours.slice(0, 20))
      problems.push(
        `types (${mode}): ${d.file ? `${d.file.fileName.replace(/.*node_modules\//, "").replace(/.*\/uses-/, "uses-")}: ` : ""}${ts.flattenDiagnosticMessageText(d.messageText, " ")}`,
      );
    if (ours.length > 20) problems.push(`types (${mode}): … and ${ours.length - 20} more`);
  }
}

for (const line of summary) console.log(line);
for (const note of notes) console.log(`note: ${note}`);
if (problems.length > 0) {
  console.error(`\nPublished packages:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(
  `Published packages: OK (${typedCount} typed subpaths resolve under bundler and node16)`,
);
