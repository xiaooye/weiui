// The published packages as a consumer gets them: the tarballs `packages/ui` packs, unpacked, and a
// scratch project that has them installed. The checks (`check:package`, `check:api`, `check:size`,
// `check:ssr`, `check:fixtures`) read only what is in the tarballs.
//
// A registry install is not possible offline, so `consumer()` installs the way a package manager
// lays out a flat `node_modules`: each tarball unpacked into it, and every dependency and peer its
// manifest declares linked from the workspace's own installed copy (after checking that copy's
// version is in the declared range). An import the manifest does not declare does not resolve.
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { scratchDir } from "./scratch-dir.mjs";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const assembledDir = join(root, "packages", "ui", "dist");

/** What `packages/ui`'s build packed: name, version, tarball path, subpaths, integrations. */
export function assembledPackages() {
  const index = join(assembledDir, "tarballs", "index.json");
  if (!existsSync(index))
    throw new Error("packages/ui is not built: run the build first (`pnpm build`)");
  return JSON.parse(readFileSync(index, "utf8")).map((item) => ({
    ...item,
    dir: join(assembledDir, item.dir),
    tarball: join(assembledDir, item.tarball),
  }));
}

/** Every file of a `.tgz` as `{ path, data, mode }`, the `package/` prefix removed. */
export function readTarball(file) {
  const data = gunzipSync(readFileSync(file));
  const files = [];
  let offset = 0;
  let longName;
  while (offset + 512 <= data.length) {
    const header = data.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const field = (start, length) =>
      header
        .subarray(start, start + length)
        .toString("utf8")
        .replace(/\0.*$/s, "");
    const size = Number.parseInt(field(124, 12).trim() || "0", 8);
    const type = field(156, 1);
    const prefix = field(345, 155);
    const name = longName ?? (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100));
    longName = undefined;
    const body = data.subarray(offset + 512, offset + 512 + size);
    if (type === "x") {
      const path = /\d+ path=([^\n]*)\n/.exec(body.toString("utf8"));
      if (path) longName = path[1];
    } else if (type === "0" || type === "") {
      const mode = Number.parseInt(field(100, 8).trim(), 8);
      files.push({ path: name.replace(/^package\//, ""), data: Buffer.from(body), mode });
    }
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return files.sort((a, b) => a.path.localeCompare(b.path));
}

function unpack(tarball, into) {
  for (const { path, data } of readTarball(tarball)) {
    const target = join(into, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, data);
  }
}

/** Where the workspace has `name` installed, if anywhere. */
function installed(name) {
  const candidates = [];
  for (const parent of ["packages", "apps"])
    for (const folder of readdirSync(join(root, parent)))
      candidates.push(join(root, parent, folder, "node_modules", name));
  candidates.push(join(root, "node_modules", name));
  candidates.push(join(root, "node_modules", ".pnpm", "node_modules", name));
  return candidates.filter((path) => existsSync(join(path, "package.json")));
}

function versionOf(dir) {
  return JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).version;
}

/** Whether `version` is in `range` (the forms manifests use: `^1.2.3`, `1.2.3`, `>=1`, `a || b`, `*`). */
export function satisfies(version, range) {
  const parse = (text) => (/(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(text) ?? []).slice(1, 4);
  const v = parse(version).map(Number);
  return range
    .split("||")
    .map((part) => part.trim())
    .some((part) => {
      if (part === "*" || part === "" || part === "x") return true;
      const op = /^(\^|~|>=|>|<=|<|=)?/.exec(part)[1] ?? "=";
      const want = parse(part);
      if (want.length === 0 || want[0] === undefined) return false;
      const w = want.map((n) => (n === undefined ? undefined : Number(n)));
      let order = 0;
      for (let i = 0; i < 3 && order === 0; i++) order = Math.sign(v[i] - (w[i] ?? 0));
      if (op === ">=") return order >= 0;
      if (op === ">") return order > 0;
      if (op === "<=") return order <= 0;
      if (op === "<") return order < 0;
      if (op === "^") {
        if (order < 0) return false;
        if (w[0] > 0 || w[1] === undefined) return v[0] === w[0];
        return v[0] === 0 && v[1] === w[1];
      }
      if (op === "~") return order >= 0 && v[0] === w[0] && (w[1] === undefined || v[1] === w[1]);
      return w.every((n, i) => n === undefined || n === v[i]);
    });
}

/** Links `name` into `nodeModules` from the workspace; an error when no copy is in `range`. */
function link(nodeModules, name, range) {
  const copies = installed(name).map((path) => realpathSync(path));
  const copy = copies.find((path) => range === undefined || satisfies(versionOf(path), range));
  if (copy === undefined)
    return `${name}${range ? `@${range}` : ""}: ${copies.length ? `the workspace has ${[...new Set(copies.map(versionOf))].join(", ")}` : "not installed in the workspace"}`;
  const target = join(nodeModules, name);
  if (existsSync(target)) return undefined;
  mkdirSync(dirname(target), { recursive: true });
  symlinkSync(copy, target, process.platform === "win32" ? "junction" : "dir");
  return undefined;
}

/** The development tools a consumer project has beside the package (types, a bundler). */
const DEV_TOOLS = ["@types/react", "@types/react-dom", "esbuild"];

/**
 * A scratch project with the published packages installed from their tarballs. `optionalPeers`:
 * also the integration subpaths' optional peers (editor, chart, data table); `companions`: also
 * the CLI and the MCP server. Rebuilt on every call, in the system's temporary folder.
 */
export function consumer({ name, optionalPeers = true, companions = false } = {}) {
  const packages = assembledPackages();
  const [main] = packages;
  const dir = join(
    scratchDir("weiui-consumer", root),
    name ?? (optionalPeers ? "full" : "minimal"),
  );
  rmSync(dir, { recursive: true, force: true });
  const nodeModules = join(dir, "node_modules");
  mkdirSync(nodeModules, { recursive: true });
  writeFileSync(
    join(dir, "package.json"),
    `${JSON.stringify({ name: "weiui-consumer", private: true, type: "module" }, null, 2)}\n`,
  );
  const problems = [];
  const installedPackages = companions ? packages : [main];
  for (const pkg of installedPackages) unpack(pkg.tarball, join(nodeModules, pkg.name));
  const own = new Set(installedPackages.map((pkg) => pkg.name));
  for (const pkg of installedPackages) {
    const manifest = JSON.parse(readFileSync(join(nodeModules, pkg.name, "package.json"), "utf8"));
    const wanted = { ...manifest.dependencies };
    for (const [peer, range] of Object.entries(manifest.peerDependencies ?? {})) {
      const optional = manifest.peerDependenciesMeta?.[peer]?.optional === true;
      const integration = Object.values(pkg.integrations ?? {}).some((list) => list.includes(peer));
      if (!optional || !integration || optionalPeers) wanted[peer] = range;
    }
    for (const [dependency, range] of Object.entries(wanted).sort()) {
      if (own.has(dependency)) {
        const version = JSON.parse(
          readFileSync(join(nodeModules, dependency, "package.json"), "utf8"),
        ).version;
        if (!satisfies(version, range))
          problems.push(`${pkg.name} wants ${dependency}@${range}, the tarball is ${version}`);
        continue;
      }
      const problem = link(nodeModules, dependency, range);
      if (problem) problems.push(`${pkg.name} depends on ${problem}`);
    }
  }
  for (const tool of DEV_TOOLS) {
    const problem = link(nodeModules, tool);
    if (problem) problems.push(problem);
  }
  if (problems.length > 0)
    throw new Error(`Cannot install the packages:\n  ${problems.join("\n  ")}`);
  return { dir, nodeModules, packages: installedPackages, main };
}

/**
 * Each published package's files, unpacked from its tarball once per call. `name` is the caller's
 * own subfolder, so two checks running at once in one worktree do not delete each other's files.
 */
export function unpacked(name = "default") {
  const dir = join(scratchDir("weiui-unpacked", root), name);
  rmSync(dir, { recursive: true, force: true });
  return assembledPackages().map((pkg) => {
    const into = join(dir, pkg.name);
    unpack(pkg.tarball, into);
    return {
      ...pkg,
      root: into,
      manifest: JSON.parse(readFileSync(join(into, "package.json"), "utf8")),
    };
  });
}
