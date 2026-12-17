// The public surface of every published package, as names: one snapshot file per entry point,
// checked in. A name added, removed, or turned from a value into a type changes a snapshot, so the
// change shows in the diff that makes it. Read from the packed tarballs, installed as a consumer
// installs them (scripts/lib/assembled.mjs); a subpath's snapshot is filed under its unit
// (`@wx-dev/ui/react/ai/headless` → `react/ai__headless.txt`, the MCP server's under `mcp/`).
//
//   node scripts/check-public-api.mjs           compare with the snapshots (after a build)
//   node scripts/check-public-api.mjs --write   rewrite the snapshots
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import ts from "typescript";
import { consumer, root } from "./lib/assembled.mjs";

const snapshots = join(root, "scripts", "baselines", "api");
const write = process.argv.includes("--write");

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

/** `name<TAB>value|type` for everything the module at `file` exports, sorted. */
function exportsOf(file) {
  const path = file.replace(/\\/g, "/");
  const program = ts.createProgram([path], {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    skipLibCheck: true,
    types: [],
  });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(path);
  const module = source && checker.getSymbolAtLocation(source);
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

const seen = new Set();
const problems = [];
const project = consumer({ name: "api", companions: true });
for (const pkg of project.packages) {
  const pkgRoot = join(project.nodeModules, pkg.name);
  const manifest = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));
  for (const [key, entry] of Object.entries(manifest.exports ?? {})) {
    const types = typesOf(entry);
    if (types === undefined) continue;
    const file = join(pkgRoot, types);
    const label = `${manifest.name}${key === "." ? "" : key.slice(1)}`;
    if (!existsSync(file)) {
      problems.push(`${label}: ${types} is not in the package`);
      continue;
    }
    // The UI package's `./<unit>/<rest>` is filed as the unit's `<rest>`; a companion by its unit.
    const [folder, rest] =
      pkg.role === "main"
        ? [key.split("/")[1], key.split("/").slice(2).join("/")]
        : [pkg.role, key === "." ? "" : key.slice(2)];
    const snapshot = join(
      snapshots,
      folder,
      `${rest === "" ? "index" : rest.replace(/\//g, "__")}.txt`,
    );
    seen.add(snapshot);
    const now = `${exportsOf(file).join("\n")}\n`;
    if (write) {
      mkdirSync(dirname(snapshot), { recursive: true });
      writeFileSync(snapshot, now);
      continue;
    }
    const before = existsSync(snapshot) ? readFileSync(snapshot, "utf8") : "";
    if (before === now) continue;
    const was = new Set(before.split("\n").filter(Boolean));
    const is = new Set(now.split("\n").filter(Boolean));
    const gone = [...was]
      .filter((line) => !is.has(line))
      .map((line) => line.replace("\t", " ("))
      .map((line) => `${line})`);
    const added = [...is]
      .filter((line) => !was.has(line))
      .map((line) => line.replace("\t", " ("))
      .map((line) => `${line})`);
    problems.push(
      `${label}:${gone.length ? `\n    gone:  ${gone.join(", ")}` : ""}${added.length ? `\n    added: ${added.join(", ")}` : ""}`,
    );
  }
}

// A snapshot nothing produces any more belongs to an entry point that was removed.
if (existsSync(snapshots))
  for (const folder of readdirSync(snapshots))
    for (const name of readdirSync(join(snapshots, folder))) {
      const snapshot = join(snapshots, folder, name);
      if (seen.has(snapshot)) continue;
      if (write) rmSync(snapshot);
      else problems.push(`${folder}/${name}: no entry point produces this snapshot any more`);
    }

if (problems.length > 0) {
  console.error(`Public API differs from its snapshots:\n  ${problems.join("\n  ")}`);
  console.error(
    "\nIf the change is meant, run `pnpm api:update` and commit the snapshots with it.",
  );
  process.exit(1);
}
console.log(write ? "Public API snapshots written." : "Public API: as its snapshots say.");
