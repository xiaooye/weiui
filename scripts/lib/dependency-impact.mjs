// pnpm v9 lock graph shared by selection, browser planning and script cache keys.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { posix } from "node:path";
import { git } from "./changed-files.mjs";

const require = createRequire(import.meta.url);
const lock = "pnpm-lock.yaml";
const groups = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];
const digest = (value) => createHash("sha256").update(value).digest("hex");
const stable = (value) =>
  JSON.stringify(value, (_, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(
          Object.keys(item)
            .sort()
            .map((key) => [key, item[key]]),
        )
      : item,
  );
const keys = (a, b) => new Set([...Object.keys(a), ...Object.keys(b)]);
const record = (value) => value && typeof value === "object" && !Array.isArray(value);

function parseLock(text) {
  const yaml = require("yaml");
  // pnpm 12 prefixes the workspace graph with the package manager's own lock.
  const documents = yaml.parseAllDocuments(text).map((doc) => {
    if (doc.errors.length) throw doc.errors[0];
    return doc.toJS({ maxAliasCount: 0 });
  });
  if (
    documents.length !== 1 &&
    !(
      documents.length === 2 &&
      documents[0]?.lockfileVersion === "9.0" &&
      documents[0]?.importers?.["."]?.packageManagerDependencies?.pnpm
    )
  )
    throw new Error("unknown lockfile documents");
  const { importers, packages, snapshots, ...settings } = documents.pop();
  if (documents.length) settings.packageManagerLock = documents[0];
  if (
    settings.lockfileVersion !== "9.0" ||
    !record(importers?.["."]) ||
    !record(packages) ||
    !record(snapshots)
  )
    throw new Error("unknown lockfile schema");
  const nodes = new Map();
  const used = new Set();
  function node(id) {
    if (!nodes.has(id)) {
      const base = id.split("(")[0];
      const snapshot = snapshots[id];
      if (!record(snapshot) || !record(packages[base]))
        throw new Error(`missing resolution: ${id}`);
      used.add(base);
      nodes.set(id, { hash: digest(stable([packages[base], snapshot])), edges: edges(snapshot) });
    }
    return nodes.get(id);
  }
  function edges(entry, dir) {
    const result = [];
    for (const [field, deps] of Object.entries(entry)) {
      if (!groups.includes(field)) {
        if (dir !== undefined || !["transitivePeerDependencies", "optional"].includes(field))
          throw new Error(`unknown dependency field: ${field}`);
        continue;
      }
      if (!record(deps)) throw new Error("invalid dependencies");
      for (const [name, spec] of Object.entries(deps)) {
        const ref = typeof spec === "string" ? spec : spec?.version;
        if (typeof ref !== "string") throw new Error(`invalid resolution: ${name}`);
        if (ref.startsWith("link:")) {
          if (!dir) throw new Error("unsupported nested link");
          const target = posix.join(dir, ref.slice(5));
          if (!Object.hasOwn(importers, target)) throw new Error(`unknown link: ${ref}`);
          result.push({ link: target });
        } else {
          const id = `${name}@${ref}`;
          result.push({ id: Object.hasOwn(snapshots, id) ? id : ref });
        }
      }
    }
    return result;
  }
  const entries = {};
  for (const [dir, entry] of Object.entries(importers)) {
    if (!record(entry) || !/^(?:\.|(?:packages|apps)\/[\w.-]+)$/.test(dir))
      throw new Error(`unknown workspace: ${dir}`);
    const links = new Set();
    const paths = new Map();
    const queue = edges(entry, dir).map((edge) => [edge, [dir]]);
    for (const [edge, path] of queue) {
      if (edge.link) {
        links.add(edge.link);
        continue;
      }
      if (paths.has(edge.id)) continue;
      const next = [...path, edge.id];
      paths.set(edge.id, next);
      for (const child of node(edge.id).edges) queue.push([child, next]);
    }
    const own = digest(stable(entry));
    const hash = digest(stable([own, [...paths.keys()].sort().map((id) => [id, node(id).hash])]));
    entries[dir] = { own, hash, links, paths };
  }
  if (used.size !== Object.keys(packages).length || nodes.size !== Object.keys(snapshots).length)
    throw new Error("unattributed lockfile records");
  return { entries, nodes, settings: digest(stable(settings)) };
}

export function graphAt(ref) {
  return parseLock(git("show", `${ref}:${lock}`));
}

let current;
export function installedGraph() {
  let source;
  try {
    source = readFileSync(new URL("../../pnpm-lock.yaml", import.meta.url), "utf8");
  } catch {
    return { hash: "missing", error: "missing lockfile" };
  }
  const hash = digest(source);
  if (current?.hash !== hash) {
    try {
      current = { hash, ...parseLock(source) };
    } catch (error) {
      current = { hash, error: error.message };
    }
  }
  return current;
}

export function dependencyImpact(files, { base = "HEAD", head, explicit = false } = {}) {
  if (!files.includes(lock)) return;
  const fallback = (reason) => ({ global: true, reason });
  try {
    const before = graphAt(head ? base : git("merge-base", base, "HEAD").trim());
    const after = head ? graphAt(head) : installedGraph();
    if (after.error) return fallback(after.error);
    if (before.settings !== after.settings)
      return fallback("lockfile settings or resolution policy changed");
    const changed = new Map();
    const consumers = new Map();
    for (const dir of keys(before.entries, after.entries)) {
      const a = before.entries[dir],
        b = after.entries[dir];
      for (const link of [...(a?.links ?? []), ...(b?.links ?? [])]) {
        if (!consumers.has(link)) consumers.set(link, new Set());
        consumers.get(link).add(dir);
      }
      if (a?.hash === b?.hash) continue;
      if (dir === ".") return fallback("root toolchain resolution changed");
      let path = [dir];
      if (a && b) {
        for (const id of new Set([...b.paths.keys(), ...a.paths.keys()])) {
          if (
            !a.paths.has(id) ||
            !b.paths.has(id) ||
            before.nodes.get(id).hash !== after.nodes.get(id).hash
          ) {
            path = b.paths.get(id) ?? a.paths.get(id);
            break;
          }
        }
        if (path.length === 1)
          for (const link of new Set([...b.links, ...a.links]))
            if (a.links.has(link) !== b.links.has(link)) {
              path.push(link);
              break;
            }
      }
      changed.set(dir, path);
    }
    if (
      explicit &&
      !head &&
      changed.size === 0 &&
      git("diff", "--name-only", base, "--", lock).trim() === ""
    )
      return fallback("filename only: no lockfile comparison");
    const direct = [...changed.keys()];
    for (const [dir, path] of changed)
      for (const consumer of consumers.get(dir) ?? []) {
        if (consumer === ".") return fallback("root workspace consumer changed");
        if (!changed.has(consumer)) changed.set(consumer, [consumer, ...path]);
      }
    return {
      global: false,
      direct,
      paths: Object.fromEntries(changed),
      reason: changed.size ? "old and new dependency consumers" : "equivalent dependency graph",
    };
  } catch (error) {
    return fallback(error.message.split("\n")[0]);
  }
}

const pages =
  /^packages\/(?:core|css|scenarios|browser-tests|tokens|a11y|react|vue|svelte|elements)\//;
export function browserInputs(files, impact) {
  const inputs = files.filter((file) => pages.test(file));
  if (
    impact?.global ||
    files.some((file) =>
      ["package.json", "pnpm-workspace.yaml", ".npmrc", "tsconfig.base.json"].includes(file),
    ) ||
    (!impact && files.includes(lock))
  )
    inputs.push(lock);
  else
    for (const dir of Object.keys(impact?.paths ?? {})) {
      if (pages.test(`${dir}/`)) inputs.push(`${dir}/package.json`);
    }
  return [...new Set(inputs)];
}

export function dependencyKeys(check, packages, graph = installedGraph()) {
  if (graph.error) return { [lock]: graph.hash };
  const result = { "(resolution policy)": graph.settings };
  const dirs = new Set(["."]);
  for (const pkg of packages) {
    if (
      check.builtFrom?.includes(pkg.name) ||
      [...(check.reads ?? []), ...(check.scripts ?? [])].some(
        (glob) =>
          glob.startsWith(`${pkg.dir}/`) ||
          glob.startsWith(`${pkg.dir.split("/")[0]}/*`) ||
          glob.startsWith("**"),
      )
    )
      dirs.add(pkg.dir);
  }
  for (const dir of dirs) {
    const entry = graph.entries[dir];
    if (!entry) return { [lock]: graph.hash };
    result[`(dependencies ${dir})`] = entry.hash;
    for (const link of entry.links) dirs.add(link);
  }
  return result;
}
