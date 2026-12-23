// Builds the published packages from the internal units' build output, deterministically:
//
//   dist/<name>/          @wx-dev/ui: every unit as a subpath (`./react`, `./core/spec`, `./css/ai.css`…)
//   dist/<name>-mcp/      the MCP server, importing the package above by its public name
//   dist/<name>-cli/      the command-line tool, likewise
//   dist/tarballs/        `npm pack` of each, and index.json describing them
//
// Only files an entry point reaches are copied (a unit's dist may hold stale chunks of earlier
// builds). An import of another unit becomes a relative path inside the one package, or the public
// name between packages; an import of a third party must be declared by the unit that makes it.
// Framework packages, and what only an integration subpath (editor, chart, data table) imports,
// become optional peers, so installing for one framework asks for nothing else.
//
//   node scripts/assemble.mjs            assemble and pack
//   node scripts/assemble.mjs --no-pack  assemble only
//   node scripts/assemble.mjs --source-maps  separate local debugger package in dist-debug
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { gunzipSync, gzipSync } from "node:zlib";
import { readTarball } from "../../../scripts/lib/assembled.mjs";
import { narrowElementsImports } from "./elements-imports.mjs";
import { attachMaps } from "./source-maps.mjs";

const here = dirname(fileURLToPath(import.meta.url));
export const packageDir = resolve(here, "..");
export const repoRoot = resolve(packageDir, "..", "..");

/** Every module specifier in a JavaScript, declaration or Svelte file, with where it sits. */
const SPECIFIER =
  /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\bexport\s*\*\s*from\s*|<reference\s+(?:path|types)=)(["'])([^"'\n]+)\2/g;
const CODE = /\.(?:m?js|d\.ts|svelte)$/;
const TEXT = /\.(?:m?js|d\.ts|svelte|css|json|md|txt|html)$/;

/** Text that can only be a template or prose, never a module specifier (`@weiui/${framework}`). */
const NOT_A_SPECIFIER = /[\s${},[\]]/;

/** Whether `offset` of `code` is on a comment line (`// … from "x"`, ` * import … from "x"`). */
function inComment(code, offset) {
  const line = code.slice(code.lastIndexOf("\n", offset - 1) + 1, offset);
  return /^\s*(?:\/\/(?!\/)|\/?\*)/.test(line);
}

export function specifiersOf(code) {
  return [...code.matchAll(SPECIFIER)]
    .filter((match) => !inComment(code, match.index))
    .map((match) => match[3])
    .filter((specifier) => !NOT_A_SPECIFIER.test(specifier));
}

/** `code` with each specifier replaced by `map(specifier)` (unchanged where it returns undefined). */
export function rewriteSpecifiers(code, map) {
  return code.replace(SPECIFIER, (whole, lead, quote, specifier, offset) => {
    if (NOT_A_SPECIFIER.test(specifier) || inComment(code, offset)) return whole;
    const next = map(specifier);
    return next === undefined ? whole : `${lead}${quote}${next}${quote}`;
  });
}

/** The package a bare specifier names: `@tiptap/react/menus` → `@tiptap/react`. */
export function packageOf(specifier) {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

const builtins = new Set(builtinModules);
function isBuiltin(specifier) {
  return specifier.startsWith("node:") || builtins.has(packageOf(specifier));
}

/** Of two ranges for one package, the one asking for the newer version. */
export function pickRange(a, b) {
  if (a === undefined) return b;
  if (b === undefined || a === b) return a;
  const version = (range) =>
    (/(\d+)\.?(\d+)?\.?(\d+)?/.exec(range) ?? []).slice(1).map((n) => Number(n ?? 0));
  const [x, y] = [version(a), version(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return (x[i] ?? 0) > (y[i] ?? 0) ? a : b;
  return a;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function toPosix(path) {
  return path.split(sep).join("/");
}

function walkFiles(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walkFiles(path));
    else found.push(path);
  }
  return found.sort();
}

/** The file paths an `exports` value names, by condition (`types`, `import`, `svelte`, `default`). */
function targetsOf(value, condition = "default", into = []) {
  if (typeof value === "string") into.push({ condition, path: value });
  else if (value && typeof value === "object")
    for (const [key, inner] of Object.entries(value)) targetsOf(inner, key, into);
  return into;
}

function mapTargets(value, map) {
  if (typeof value === "string") return map(value);
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [key, mapTargets(inner, map)]),
  );
}

/** The file an export value resolves to for a declaration (`types`) or for code. */
function exportFile(value, wantTypes) {
  const targets = targetsOf(value);
  const types = targets.find((t) => t.condition === "types" || t.path.endsWith(".d.ts"));
  if (wantTypes) return types?.path;
  return targets.find((t) => t !== types && !t.path.endsWith(".d.ts"))?.path;
}

function loadUnit(name) {
  const dir = join(repoRoot, "packages", name);
  const manifest = readJson(join(dir, "package.json"));
  return { name, dir, manifest };
}

/** The relative path from one published file to another, as an import specifier. */
function relativeSpecifier(fromPublished, toPublished) {
  const path = posix.relative(posix.dirname(fromPublished), toPublished);
  return path.startsWith(".") ? path : `./${path}`;
}

/**
 * Copies `seeds` (unit-relative files) and everything they import into `outDir/<prefix>`, rewriting
 * imports of other units with `resolveInternal`. Returns the third-party packages each seed reaches.
 */
class Copier {
  constructor({ outDir, resolveInternal, transformText }) {
    this.outDir = outDir;
    this.resolveInternal = resolveInternal;
    this.transformText = transformText;
    /** published path → { unit, source } */
    this.files = new Map();
    this.problems = [];
  }

  /** `unit`-relative `path` (`./dist/x.js`) → its published path (`react/x.js`). */
  publishedPath(unit, path) {
    const inDist = path.replace(/^\.\//, "");
    return unit.prefix === "" ? inDist : posix.join(unit.prefix, inDist.replace(/^dist\//, ""));
  }

  /** Copies the file and what it reaches; returns the set of external packages reached. */
  reach(unit, path, externals = new Set(), seen = new Set()) {
    const source = join(unit.dir, path);
    const key = `${unit.name}:${path}`;
    if (seen.has(key)) return externals;
    seen.add(key);
    if (!existsSync(source) || !statSync(source).isFile()) {
      this.problems.push(`${unit.name}: ${path} is not built`);
      return externals;
    }
    const published = this.publishedPath(unit, path);
    const isCode = CODE.test(path);
    let text = TEXT.test(path) ? readFileSync(source, "utf8") : undefined;
    const next = [];
    if (isCode && text !== undefined) {
      text = rewriteSpecifiers(text, (specifier) => {
        if (specifier.startsWith(".")) {
          const target = this.resolveRelative(unit, path, specifier);
          if (target === undefined) {
            this.problems.push(`${unit.name}: ${path} imports ${specifier}, which is not built`);
            return undefined;
          }
          next.push([unit, target]);
          return undefined;
        }
        if (isBuiltin(specifier)) return undefined;
        if (specifier.startsWith("@weiui/")) {
          const found = this.resolveInternal(unit, specifier, path.endsWith(".d.ts"));
          if (found === undefined) {
            this.problems.push(
              `${unit.name}: ${path} imports ${specifier}, which nothing provides`,
            );
            return undefined;
          }
          if (found.external !== undefined) {
            externals.add(packageOf(found.external));
            return found.external;
          }
          next.push([found.unit, found.path]);
          // A declaration names the module (`../core/index.js`); TypeScript finds its types.
          return relativeSpecifier(
            published,
            this.publishedPath(found.unit, found.module ?? found.path),
          );
        }
        externals.add(packageOf(specifier));
        return undefined;
      });
      text = text.replace(/\n?\/\/# sourceMappingURL=\S+\s*$/, "\n");
    }
    if (text !== undefined && this.transformText) text = this.transformText(text, published);
    this.files.set(published, { text, source });
    for (const [nextUnit, nextPath] of next) this.reach(nextUnit, nextPath, externals, seen);
    return externals;
  }

  /** A relative import of `path` resolved to a unit-relative file, as Node or TypeScript would. */
  resolveRelative(unit, path, specifier) {
    const base = posix.join(posix.dirname(path), specifier);
    const candidates = path.endsWith(".d.ts")
      ? [
          base.replace(/\.m?js$/, ".d.ts"),
          base,
          `${base}.d.ts`,
          `${base}/index.d.ts`,
          base.replace(/\.m?js$/, ".d.mts"),
        ]
      : [base, `${base}.js`, `${base}/index.js`];
    for (const candidate of candidates) {
      const file = join(unit.dir, candidate);
      if (existsSync(file) && statSync(file).isFile()) return `./${posix.normalize(candidate)}`;
    }
    return undefined;
  }

  copyTree(unit, dirPath) {
    if (!existsSync(join(unit.dir, dirPath))) {
      this.problems.push(`${unit.name}: ${dirPath} is not built`);
      return;
    }
    for (const file of walkFiles(join(unit.dir, dirPath))) {
      const path = `./${toPosix(relative(unit.dir, file))}`;
      if (path.endsWith(".map")) continue;
      this.reach(unit, path);
    }
  }

  write() {
    for (const [published, { text, source }] of [...this.files].sort(([a], [b]) =>
      a.localeCompare(b),
    )) {
      const target = join(this.outDir, published);
      mkdirSync(dirname(target), { recursive: true });
      if (text === undefined) copyFileSync(source, target);
      else writeFileSync(target, text);
    }
  }
}

function sortObject(object) {
  return Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
}

function metadata(template) {
  const { description, keywords, author, license, homepage, bugs, repository, engines } = template;
  return { description, keywords, author, license, homepage, bugs, repository, engines };
}

function writeManifest(dir, manifest) {
  const clean = Object.fromEntries(
    Object.entries(manifest).filter(
      ([, value]) =>
        value !== undefined && !(typeof value === "object" && Object.keys(value).length === 0),
    ),
  );
  writeFileSync(join(dir, "package.json"), `${JSON.stringify(clean, null, 2)}\n`);
}

function copyText(from, to, transform) {
  writeFileSync(to, transform(readFileSync(from, "utf8")));
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function packEnvironment(distributionFile) {
  try {
    const npm = spawnSync("npm --version", { encoding: "utf8", shell: true });
    const config = spawnSync("npm config list --json", { encoding: "utf8", shell: true });
    if (npm.status !== 0 || !/^\d+\.\d+\.\d+/.test(npm.stdout.trim()) || config.status !== 0)
      return undefined;
    const env = Object.entries(process.env)
      .filter(([key]) => /^(npm_config_|node_options$|path$)/i.test(key))
      .sort();
    return sha256(
      JSON.stringify({
        npm: npm.stdout.trim(),
        config: JSON.parse(config.stdout),
        env,
        platform: process.platform,
        arch: process.arch,
        node: process.version,
        umask: process.umask(),
        cwd: process.cwd(),
        sources: [
          fileURLToPath(import.meta.url),
          distributionFile,
          join(packageDir, "assembly.json"),
        ].map((path) => sha256(readFileSync(path))),
      }),
    );
  } catch {
    return undefined;
  }
}

/** Include everything in the staged package; npm itself decides which files to include. */
function packKey(dir, environment) {
  if (environment === undefined) return undefined;
  try {
    const entries = [];
    function visit(path) {
      const stat = lstatSync(path);
      const name = toPosix(relative(dir, path));
      if (stat.isDirectory()) {
        entries.push([name, "directory", stat.mode]);
        for (const child of readdirSync(path).sort()) visit(join(path, child));
      } else if (stat.isFile()) {
        entries.push([name, "file", stat.mode, sha256(readFileSync(path))]);
      } else {
        throw new Error("Unknown staged file type");
      }
    }
    visit(dir);
    return sha256(JSON.stringify([environment, entries]));
  } catch {
    return undefined;
  }
}

function previousPacks(finalDir) {
  try {
    const tarballs = join(finalDir, "tarballs");
    const index = join(tarballs, "index.json");
    if (
      !lstatSync(finalDir).isDirectory() ||
      !lstatSync(tarballs).isDirectory() ||
      !lstatSync(index).isFile()
    )
      return [];
    const entries = readJson(index);
    return Array.isArray(entries) ? entries : [];
  } catch {
    return [];
  }
}

function reusePack(finalDir, previous, item, tarballs) {
  if (item.packKey === undefined) return false;
  // Derive the only permitted archive path from the freshly generated manifest.
  const filename = `${item.name.replace(/^@/, "").replace("/", "-")}-${item.version}.tgz`;
  if (!/^[a-z0-9][a-z0-9._+-]*\.tgz$/i.test(filename)) return false;
  const archive = `tarballs/${filename}`;
  const cached = previous.find(
    (entry) =>
      entry?.name === item.name &&
      entry.version === item.version &&
      entry.packKey === item.packKey &&
      entry.tarball === archive,
  );
  if (!cached) return false;
  try {
    const source = join(finalDir, archive);
    if (!lstatSync(source).isFile()) return false;
    const bytes = readFileSync(source);
    if (sha256(bytes) !== cached.tarballSha256) return false;
    const target = join(tarballs, filename);
    writeFileSync(target, bytes);
    item.tarball = target;
    return true;
  } catch {
    return false;
  }
}

/**
 * Keep related offline pages close enough for gzip's 32 KiB history to reuse
 * their shared text. Move whole npm entries, including the original headers
 * and padding. Leave archives with extended headers or links in npm order.
 */
function compressCompanion(file) {
  const original = readFileSync(file);
  const tar = gunzipSync(original);
  const entries = [];
  let offset = 0;
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    if (header[156] !== 48 && header[156] !== 0) return;
    const size = Number.parseInt(header.toString("ascii", 124, 136), 8);
    const end = offset + 512 + Math.ceil(size / 512) * 512;
    if (!Number.isSafeInteger(end) || end <= offset || end > tar.length) return;
    const text = tar.toString("utf8", offset + 512, offset + 512 + size);
    const phrases = new Set();
    for (let i = 0; i + 8 <= text.length; i++) phrases.add(text.slice(i, i + 8));
    entries.push({ bytes: tar.subarray(offset, end), phrases });
    offset = end;
  }
  // Only the small CLI and MCP bundles use this quadratic ordering pass.
  // Ties keep npm's deterministic order.
  const ordered = [];
  let next = 0;
  while (entries.length) {
    const [current] = entries.splice(next, 1);
    ordered.push(current.bytes);
    let best = -1;
    for (const [i, candidate] of entries.entries()) {
      let shared = 0;
      for (const phrase of candidate.phrases) if (current.phrases.has(phrase)) shared++;
      if (shared > best) {
        next = i;
        best = shared;
      }
    }
  }
  const compressed = gzipSync(Buffer.concat([...ordered, tar.subarray(offset)]), { level: 9 });
  if (compressed.length >= original.length) return;
  const files = readTarball(file);
  writeFileSync(file, compressed);
  if (!isDeepStrictEqual(files, readTarball(file)))
    throw new Error(`Companion compression changed the contents of ${file}`);
}

/** Assembles every published package into `outDir`; returns what it built. */
export async function assemble({
  maps = false,
  outDir: finalDir = join(packageDir, maps ? "dist-debug" : "dist"),
  pack = true,
} = {}) {
  // Built beside the output and moved into place at the end: a failed run leaves the last good one.
  const outDir = `${finalDir}.partial`;
  const template = readJson(join(packageDir, "package.json"));
  const config = readJson(join(packageDir, "assembly.json"));
  const distributionFile = join(repoRoot, "packages", "core", "dist", "distribution.js");
  if (!existsSync(distributionFile))
    throw new Error("packages/core is not built (dist/distribution.js is missing)");
  const distribution = await import(pathToFileURL(distributionFile).href);
  const problems = [];
  if (distribution.packageName !== template.name)
    problems.push(
      `packages/core/src/distribution.ts says ${distribution.packageName}, packages/ui/package.json says ${template.name}: run \`pnpm package:sync\``,
    );
  const name = template.name;
  const version = template.version;
  const packageReadme = (text) =>
    distribution
      .publicText(text.replace(/^<!--[\s\S]*?-->\s*/, ""))
      .replace(
        /^(# [^\n]+)\n/,
        `$1\n\nWeiUI v${version} · [Releases and component matrix](${distribution.docsUrl}/facts.json)\n`,
      );
  const slug = (packageName) => packageName.split("/").pop();

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  // ── @wx-dev/ui ────────────────────────────────────────────────────────────────────────────
  const units = new Map(
    distribution.bundledUnits.map((unitName) => {
      const unit = loadUnit(unitName);
      return [unitName, { ...unit, prefix: unitName }];
    }),
  );
  const mainDir = join(outDir, slug(name));
  const copier = new Copier({
    outDir: mainDir,
    resolveInternal(from, specifier, wantTypes) {
      const match = /^@weiui\/([^/]+)(\/.*)?$/.exec(specifier);
      const unit = match && units.get(match[1]);
      const declared = { ...from.manifest.dependencies, ...from.manifest.peerDependencies };
      if (
        !unit ||
        (unit !== from && declared[specifier.split("/").slice(0, 2).join("/")] === undefined)
      )
        return undefined;
      const entry = unit.manifest.exports?.[`.${match[2] ?? ""}`];
      const path = entry === undefined ? undefined : exportFile(entry, wantTypes);
      const module = entry === undefined ? undefined : exportFile(entry, false);
      return path === undefined ? undefined : { unit, path, module };
    },
    transformText: (text) => distribution.publicText(text),
  });

  const exportsMap = { "./package.json": "./package.json" };
  /** public subpath → packages its code reaches */
  const reached = new Map();
  const bins = {};
  for (const unit of units.values()) {
    const unitExports = unit.manifest.exports ?? {};
    for (const [key, value] of Object.entries(unitExports)) {
      // Private links between workspace units are copied through reach(), never exported.
      if (key.startsWith("./internal/")) continue;
      const subpath = `./${unit.name}${key === "." ? "" : key.slice(1)}`;
      exportsMap[subpath] = mapTargets(value, (path) => `./${copier.publishedPath(unit, path)}`);
      const externals = new Set();
      for (const target of targetsOf(value)) {
        if (target.path.includes("*")) {
          copier.copyTree(unit, posix.dirname(target.path));
          continue;
        }
        copier.reach(unit, target.path, externals);
      }
      reached.set(subpath.slice(2), externals);
    }
    if (config.copyWhole.includes(unit.name)) copier.copyTree(unit, "./dist");
    for (const [command, path] of Object.entries(unit.manifest.bin ?? {})) {
      copier.reach(unit, path.startsWith("./") ? path : `./${path}`);
      bins[command] = `./${copier.publishedPath(unit, path.startsWith("./") ? path : `./${path}`)}`;
    }
  }
  problems.push(...copier.problems);

  // Who needs what: a dependency, a peer, or an optional peer only an integration subpath needs.
  // A hard dependency on a React adapter would auto-install React in plain HTML apps.
  const runtimePeers = new Set(config.runtimePeers);
  const declaredRange = (pkg) => {
    let range;
    for (const unit of units.values()) {
      const all = { ...unit.manifest.dependencies, ...unit.manifest.peerDependencies };
      if (all[pkg] !== undefined && !all[pkg].startsWith("workspace:"))
        range = pickRange(range, all[pkg]);
    }
    return range;
  };
  const integrationOnly = new Map();
  const everywhere = new Set();
  for (const [subpath, externals] of reached)
    for (const pkg of externals) {
      if (config.integrations[subpath] !== undefined) {
        if (!integrationOnly.has(pkg)) integrationOnly.set(pkg, new Set());
        integrationOnly.get(pkg).add(subpath);
      } else everywhere.add(pkg);
    }
  for (const [subpath, integration] of Object.entries(config.integrations))
    for (const pkg of integration.alsoNeeds) {
      if (!integrationOnly.has(pkg)) integrationOnly.set(pkg, new Set());
      integrationOnly.get(pkg).add(subpath);
    }
  const dependencies = {};
  const peerDependencies = {};
  const peerDependenciesMeta = {};
  /** integration subpath → the packages it needs installed */
  const integrationPeers = {};
  for (const pkg of [...new Set([...everywhere, ...integrationOnly.keys()])].sort()) {
    const peerName = pkg.startsWith("@types/") ? undefined : pkg;
    const range = declaredRange(pkg);
    if (range === undefined) {
      problems.push(`${pkg} is imported but no unit declares it as a dependency or peer`);
      continue;
    }
    if (runtimePeers.has(pkg)) {
      peerDependencies[pkg] = range;
      peerDependenciesMeta[pkg] = { optional: true };
    } else if (!everywhere.has(pkg) && peerName !== undefined) {
      // A pinned version is what the unit builds with; a peer accepts that line's later releases.
      peerDependencies[pkg] = /^\d/.test(range) ? `^${range}` : range;
      peerDependenciesMeta[pkg] = { optional: true };
      for (const subpath of integrationOnly.get(pkg)) {
        integrationPeers[subpath] ??= [];
        integrationPeers[subpath].push(pkg);
      }
    } else dependencies[pkg] = range;
  }
  // `react-dom` comes with `react`: a React app has both, and peers say so.
  for (const pkg of runtimePeers)
    if (peerDependencies[pkg] === undefined && declaredRange(pkg) !== undefined) {
      peerDependencies[pkg] = declaredRange(pkg);
      peerDependenciesMeta[pkg] = { optional: true };
    }

  narrowElementsImports(copier.files, relativeSpecifier);
  if (maps) attachMaps(copier.files, units, distribution.publicText);
  copier.write();
  const sideEffects = ["*.css"];
  writeManifest(mainDir, {
    name,
    version,
    ...metadata(template),
    type: "module",
    sideEffects,
    exports: exportsMap,
    bin: sortObject(bins),
    files: [...new Set([...copier.files.keys()].map((path) => path.split("/")[0]))].sort(),
    dependencies: sortObject(dependencies),
    peerDependencies: sortObject(peerDependencies),
    peerDependenciesMeta: sortObject(peerDependenciesMeta),
    publishConfig: template.publishConfig,
  });
  copyText(join(packageDir, "README.md"), join(mainDir, "README.md"), packageReadme);
  copyFileSync(join(repoRoot, "LICENSE"), join(mainDir, "LICENSE"));

  const built = [
    {
      role: "main",
      name,
      version,
      dir: mainDir,
      subpaths: Object.keys(exportsMap).filter((key) => key !== "./package.json"),
      integrations: sortObject(integrationPeers),
      fileCount: copier.files.size + 3,
    },
  ];

  // ── companions: the MCP server and the CLI ─────────────────────────────────────────────────
  const companionNames = Object.fromEntries(
    Object.entries(config.companions).map(([unit, { suffix }]) => [unit, `${name}${suffix}`]),
  );
  for (const [unitName, companion] of Object.entries(config.companions)) {
    const unit = { ...loadUnit(unitName), prefix: "" };
    const companionName = companionNames[unitName];
    const dir = join(outDir, slug(companionName));
    const uses = new Set();
    const companionCopier = new Copier({
      outDir: dir,
      resolveInternal(_from, specifier) {
        const external = distribution.publicModule(specifier);
        if (external === undefined) return undefined;
        uses.add(packageOf(external));
        return { external };
      },
    });
    const seeds = [
      ...Object.values(unit.manifest.bin ?? {}),
      ...Object.values(unit.manifest.exports ?? {}).flatMap((value) =>
        targetsOf(value).map((target) => target.path),
      ),
    ].map((path) => (path.startsWith("./") ? path : `./${path}`));
    const externals = new Set();
    for (const seed of [...new Set(seeds)].sort()) companionCopier.reach(unit, seed, externals);
    for (const entry of unit.manifest.files ?? []) {
      if (entry === "dist" || entry === "README.md") continue;
      // A folder the unit's `prepack` would copy in (the MCP server's registry) comes from its source.
      const fallback = companion.extraFiles[entry];
      const source = [join(unit.dir, entry), fallback && join(repoRoot, fallback)].find(
        (path) => path && existsSync(path),
      );
      if (source === undefined) {
        problems.push(`"${entry}" of ${unitName}'s files is not built`);
        continue;
      }
      if (statSync(source).isFile()) {
        companionCopier.files.set(entry, { text: undefined, source });
        continue;
      }
      for (const file of walkFiles(source)) {
        const published = posix.join(entry, toPosix(relative(source, file)));
        companionCopier.files.set(published, { text: undefined, source: file });
      }
    }
    problems.push(...companionCopier.problems.map((problem) => `${companionName}: ${problem}`));
    companionCopier.write();

    const ownDependencies = {};
    for (const pkg of [...externals].sort()) {
      if (uses.has(pkg)) continue;
      const range = unit.manifest.dependencies?.[pkg] ?? unit.manifest.peerDependencies?.[pkg];
      if (range === undefined)
        problems.push(`${companionName}: imports ${pkg}, which ${unitName} does not declare`);
      else ownDependencies[pkg] = range;
    }
    for (const pkg of uses) ownDependencies[pkg] = version;
    writeManifest(dir, {
      name: companionName,
      version,
      ...metadata(template),
      description: unit.manifest.description,
      keywords: unit.manifest.keywords,
      repository: { ...template.repository, directory: `packages/${unitName}` },
      type: "module",
      exports: unit.manifest.exports,
      bin: unit.manifest.bin,
      files: [
        ...new Set([...companionCopier.files.keys()].map((path) => path.split("/")[0])),
      ].sort(),
      dependencies: sortObject(ownDependencies),
      publishConfig: template.publishConfig,
    });
    copyText(join(unit.dir, "README.md"), join(dir, "README.md"), packageReadme);
    copyFileSync(join(repoRoot, "LICENSE"), join(dir, "LICENSE"));
    built.push({
      role: unitName,
      name: companionName,
      version,
      dir,
      subpaths: Object.keys(unit.manifest.exports ?? {}),
      fileCount: companionCopier.files.size + 3,
    });
  }

  if (problems.length > 0) {
    rmSync(outDir, { recursive: true, force: true });
    throw new Error(`Assembly failed:\n  ${problems.join("\n  ")}`);
  }

  if (pack) {
    const tarballs = join(outDir, "tarballs");
    mkdirSync(tarballs, { recursive: true });
    const previous = previousPacks(finalDir);
    const environment = packEnvironment(distributionFile);
    for (const item of built) {
      item.packKey = packKey(item.dir, environment);
      const reused = reusePack(finalDir, previous, item, tarballs);
      if (!reused) {
        const result = spawnSync(`npm pack "${item.dir}" --json --pack-destination "${tarballs}"`, {
          encoding: "utf8",
          shell: true,
        });
        if (result.status !== 0) throw new Error(`npm pack ${item.name} failed:\n${result.stderr}`);
        const [info] = JSON.parse(result.stdout.slice(result.stdout.indexOf("[")));
        item.tarball = join(tarballs, info.filename);
        if (!maps && (item.role === "cli" || item.role === "mcp")) compressCompanion(item.tarball);
      }
      const files = readTarball(item.tarball);
      const archive = readFileSync(item.tarball);
      item.size = archive.length;
      item.unpackedSize = files.reduce((size, file) => size + file.data.length, 0);
      item.packedFiles = files.map((file) => file.path).sort();
      item.tarballSha256 = sha256(archive);
      console.log(
        `${item.name}@${item.version}: ${reused ? "reused" : "packed"} sha256=${item.tarballSha256}`,
      );
    }
    writeFileSync(
      join(tarballs, "index.json"),
      `${JSON.stringify(
        built.map((item) => ({
          ...item,
          dir: toPosix(relative(outDir, item.dir)),
          tarball: toPosix(relative(outDir, item.tarball)),
        })),
        null,
        2,
      )}\n`,
    );
  }
  rmSync(finalDir, { recursive: true, force: true });
  renameSync(outDir, finalDir);
  for (const item of built) {
    item.dir = join(finalDir, relative(outDir, item.dir));
    if (item.tarball) item.tarball = join(finalDir, relative(outDir, item.tarball));
  }
  return built;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const built = await assemble({
    pack: !process.argv.includes("--no-pack"),
    maps: process.argv.includes("--source-maps"),
  });
  for (const item of built)
    console.log(
      `${item.name}@${item.version}: ${item.fileCount} files${item.size === undefined ? "" : `, ${(item.size / 1000).toFixed(1)} kB packed`}`,
    );
}
