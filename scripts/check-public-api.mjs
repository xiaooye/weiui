// The public surface of every published package: one pair of snapshot files per entry point,
// checked in. `<entry>.txt` holds the exported names (`name<TAB>value|type`); `<entry>.sig.txt`
// holds their type signatures (scripts/lib/api-signatures.mjs: one line per export and per member
// — a prop's type, a callback's parameters, a member turned optional). Any change to either shows
// in the diff that makes it, and fails here until it is accepted with `pnpm api:update`. Read from
// the packed tarballs, installed as a consumer installs them (scripts/lib/assembled.mjs); a
// subpath's snapshots are filed under its unit (`@wx-dev/ui/react/ai/headless` →
// `react/ai__headless.txt`, the MCP server's under `mcp/`).
//
//   node scripts/check-public-api.mjs           compare with the snapshots (after a build)
//   node scripts/check-public-api.mjs --json    the same, the result as one JSON object on stdout
//   node scripts/check-public-api.mjs --write   rewrite the snapshots
//   node scripts/check-public-api.mjs --weak    also list the public members whose signature names
//                                               `any`, `unknown`, `{}`, `Function` or `object`
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import ts from "typescript";
import {
  describeChange,
  diffSignatures,
  signaturesOf,
  weakTypesIn,
} from "./lib/api-signatures.mjs";
import { consumer, root } from "./lib/assembled.mjs";

const snapshots = join(root, "scripts", "baselines", "api");
const write = process.argv.includes("--write");
const json = process.argv.includes("--json");
const weak = process.argv.includes("--weak");
/** How many changed lines of one entry point a failure prints (the rest are counted). */
const SHOWN = 25;

/** The declaration file an `exports` entry points at, if it has one. */
function typesOf(entry) {
  if (typeof entry === "string") return entry.endsWith(".d.ts") ? entry : undefined;
  if (entry === null || typeof entry !== "object") return undefined;
  if (typeof entry.types === "string") return entry.types;
  for (const value of Object.values(entry)) {
    const found = typesOf(value);
    if (found !== undefined) return found;
  }
  return undefined;
}

const slash = (path) => path.replace(/\\/g, "/");
const started = performance.now();
const project = consumer({ name: "api", companions: true });
const nodeModules = `${slash(project.nodeModules)}/`;

// Every entry point, then one program over all of them (one parse of the shared declarations).
const entries = [];
const problems = [];
for (const pkg of project.packages) {
  const pkgRoot = join(project.nodeModules, pkg.name);
  const manifest = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));
  for (const [key, entry] of Object.entries(manifest.exports ?? {})) {
    const types = typesOf(entry);
    if (types === undefined) continue;
    const file = join(pkgRoot, types);
    const label = `${manifest.name}${key === "." ? "" : key.slice(1)}`;
    if (!existsSync(file)) {
      problems.push({ entry: label, message: `${types} is not in the package` });
      continue;
    }
    // The UI package's `./<unit>/<rest>` is filed as the unit's `<rest>`; a companion by its unit.
    const [folder, rest] =
      pkg.role === "main"
        ? [key.split("/")[1], key.split("/").slice(2).join("/")]
        : [pkg.role, key === "." ? "" : key.slice(2)];
    const base = join(snapshots, folder, rest === "" ? "index" : rest.replace(/\//g, "__"));
    entries.push({ label, file: slash(file), base });
  }
}

const program = ts.createProgram(
  entries.map((entry) => entry.file),
  {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    // Strict, so a prop typed by the checker (a Vue component's) keeps `| null`.
    strict: true,
    skipLibCheck: true,
    types: [],
  },
);
const checker = program.getTypeChecker();
const ownRoots = project.packages.map((pkg) => `${nodeModules}${pkg.name}/`);
const isOwn = (sourceFile) => ownRoots.some((own) => slash(sourceFile.fileName).startsWith(own));
const describeForeign = (sourceFile) => {
  const path = slash(sourceFile.fileName);
  const after = path.slice(path.lastIndexOf("/node_modules/") + "/node_modules/".length);
  const parts = after.split("/");
  return after.includes("/node_modules/") || path.includes("/node_modules/")
    ? parts[0].startsWith("@")
      ? `${parts[0]}/${parts[1]}`
      : parts[0]
    : "the TypeScript library";
};

/** `name<TAB>value|type` for everything the module exports, sorted. */
function namesOf(sourceFile) {
  const module = checker.getSymbolAtLocation(sourceFile);
  if (!module) return [];
  return checker
    .getExportsOfModule(module)
    .map((symbol) => {
      const target =
        symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      return `${symbol.getName()}\t${target.flags & ts.SymbolFlags.Value ? "value" : "type"}`;
    })
    .sort();
}

// Where each declaration is written out in full: the first entry point that exports it, else the
// first whose signatures reach it (scripts/lib/api-signatures.mjs, `internal:`); the others say
// `as in <that snapshot>`.
const homes = new Map();
const snapshotName = (base) => slash(relative(snapshots, `${base}.sig.txt`));
for (const { file, base } of entries) {
  const sourceFile = program.getSourceFile(file);
  const module = sourceFile && checker.getSymbolAtLocation(sourceFile);
  if (!module) continue;
  for (const symbol of checker.getExportsOfModule(module)) {
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    if (!homes.has(target)) homes.set(target, snapshotName(base));
  }
}

const seen = new Set();
const failures = [];
const weakMembers = [];
let bytes = 0;
for (const { label, file, base } of entries) {
  const sourceFile = program.getSourceFile(file);
  const names = `${(sourceFile ? namesOf(sourceFile) : []).join("\n")}\n`;
  const signatureLines = sourceFile
    ? signaturesOf(checker, sourceFile, isOwn, describeForeign, {
        label: snapshotName(base),
        homes,
      })
    : [];
  // The consumer's directory is a temporary one: a line naming it would differ per machine.
  const leaked = signatureLines.find(
    (line) => line.includes(nodeModules) || /[A-Za-z]:[\\/]/.test(line),
  );
  if (leaked !== undefined)
    problems.push({ entry: label, message: `a signature names an absolute path: ${leaked}` });
  const signatures = `${signatureLines.join("\n")}\n`;
  bytes += signatures.length + names.length;
  if (weak)
    for (const line of signatureLines) {
      const found = weakTypesIn(line.slice(line.indexOf("\t") + 1));
      if (found.length)
        weakMembers.push({ entry: label, key: line.split("\t")[0], weak: found, line });
    }
  for (const [snapshot, now, kind] of [
    [`${base}.txt`, names, "names"],
    [`${base}.sig.txt`, signatures, "signatures"],
  ]) {
    seen.add(snapshot);
    if (write) {
      mkdirSync(dirname(snapshot), { recursive: true });
      writeFileSync(snapshot, now);
      continue;
    }
    const before = existsSync(snapshot) ? readFileSync(snapshot, "utf8") : "";
    if (before === now) continue;
    // Both files are `key<TAB>text` lines: a name's text is `value` or `type`.
    const changes = diffSignatures(before, now);
    failures.push({ entry: label, snapshot: slash(relative(root, snapshot)), kind, changes });
  }
}

// A snapshot nothing produces any more belongs to an entry point that was removed.
if (existsSync(snapshots))
  for (const folder of readdirSync(snapshots))
    for (const name of readdirSync(join(snapshots, folder))) {
      const snapshot = join(snapshots, folder, name);
      if (seen.has(snapshot)) continue;
      if (write) rmSync(snapshot);
      else
        problems.push({
          entry: `${folder}/${name}`,
          message: "no entry point produces this snapshot any more",
        });
    }

const seconds = ((performance.now() - started) / 1000).toFixed(1);
const fix =
  "If the change is meant, run `pnpm api:update` and commit the snapshots with it; if not, change the declaration back.";
const ok = problems.length === 0 && failures.length === 0;
if (json) {
  console.log(
    JSON.stringify({
      ok,
      entries: entries.length,
      snapshotBytes: bytes,
      seconds: Number(seconds),
      problems,
      failures,
      ...(weak ? { weak: weakMembers } : {}),
      ...(ok ? {} : { fix }),
    }),
  );
  process.exit(ok ? 0 : 1);
}
if (weak) {
  const byWord = {};
  for (const member of weakMembers)
    for (const word of member.weak) byWord[word] = (byWord[word] ?? 0) + 1;
  console.log(`Public members naming a weak type: ${weakMembers.length} ${JSON.stringify(byWord)}`);
  for (const member of weakMembers)
    console.log(`  ${member.entry}  ${member.line.replace("\t", "  ")}`);
}
if (!ok) {
  const lines = problems.map(({ entry, message }) => `${entry}: ${message}`);
  for (const { entry, snapshot, kind, changes } of failures) {
    lines.push(`${entry} (${kind}, ${snapshot}): ${changes.length} changed`);
    for (const change of changes.slice(0, SHOWN)) lines.push(`    ${describeChange(change)}`);
    if (changes.length > SHOWN)
      lines.push(
        `    … and ${changes.length - SHOWN} more (\`pnpm api:update\`, then \`git diff ${snapshot}\`)`,
      );
  }
  console.error(`Public API differs from its snapshots:\n  ${lines.join("\n  ")}`);
  console.error(`\n${fix}`);
  process.exit(1);
}
console.log(
  write
    ? `Public API snapshots written (${entries.length} entry points, ${(bytes / 1024).toFixed(0)} KB, ${seconds} s).`
    : `Public API: as its snapshots say (${entries.length} entry points, names and signatures, ${seconds} s).`,
);
