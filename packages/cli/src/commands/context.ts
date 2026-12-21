import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getComponentMetadata } from "@weiui/core/registry";
import { IMPORT_SUBPATHS } from "@weiui/mcp/component-facts";
import { FRAMEWORKS, packageFor, parseFramework } from "../framework.js";
import { packageName } from "../package-name.js";

function read(file: string) {
  if (!existsSync(file)) return {};
  const data = JSON.parse(readFileSync(file, "utf8"));
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw Error("Expected a JSON object");
  return data;
}

/** Only expose known dependency names. Dependency ranges may contain private paths or credentials. */
export function context(cwd: string, version: string, names: string[], override?: string) {
  const pkg = read(join(cwd, "package.json"));
  const deps = { ...pkg.peerDependencies, ...pkg.devDependencies, ...pkg.dependencies };
  const signals = {
    react: ["react", "next"],
    vue: ["vue", "nuxt"],
    svelte: ["svelte", "@sveltejs/kit"],
    elements: ["astro"],
  };
  const candidates = FRAMEWORKS.filter((f) => signals[f].some((d) => Object.hasOwn(deps, d)));
  const explicit = parseFramework(override);
  const configured = explicit
    ? undefined
    : parseFramework(read(join(cwd, "weiui.config.json")).framework);
  if (!candidates.length && existsSync(join(cwd, "index.html"))) candidates.push("elements");
  const runtime = explicit ?? configured ?? (candidates.length === 1 ? candidates[0] : null);
  const source = explicit
    ? "flag"
    : configured
      ? "config"
      : runtime
        ? "detected"
        : candidates.length
          ? "ambiguous"
          : "unknown";
  const local = read(join(cwd, "node_modules", packageName, "package.json"));
  const installed =
    local.name === packageName &&
    typeof local.version === "string" &&
    /^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(local.version)
      ? local.version
      : null;
  const components = Array.from(new Set(names)).map((request) => {
    const entry = getComponentMetadata(request);
    if (!entry) return { name: request, status: "unknown", runtimes: [], module: null };
    const { name, frameworks, status } = entry;
    const runtimes = FRAMEWORKS.filter((f) => frameworks[f]);
    const subpath = IMPORT_SUBPATHS[name === "Chart" ? "BarChart" : name];
    const module =
      runtime && frameworks[runtime]
        ? subpath?.endsWith("/ai")
          ? packageFor(runtime) + "/ai"
          : (subpath ?? packageFor(runtime))
        : null;
    return { name, status, runtimes, module };
  });
  const styles = [packageName + "/tokens/tokens.css", packageName + "/css"];
  if (components.some((c) => c.module?.endsWith("/ai"))) styles.push(packageName + "/css/ai.css");
  return {
    schemaVersion: 1,
    version,
    package: packageName,
    declared: Object.hasOwn(deps, packageName),
    installed,
    runtime,
    source,
    candidates,
    styles,
    components,
  };
}
