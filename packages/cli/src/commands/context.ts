import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { getComponentMetadata } from "@weiui/core/registry";
import { workflowCatalog } from "@weiui/core/registry/workflows";
import { IMPORT_SUBPATHS } from "@weiui/mcp/component-facts";
import type { RegistryIndex } from "@weiui/mcp/registry-loader";
import { checkUsage, type UsageSyntax } from "@weiui/mcp/tools/check-usage";
import { type CliFramework, FRAMEWORKS, packageFor, parseFramework } from "../framework.js";
import { mcpPackageName, packageName } from "../package-name.js";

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
  const components = [...new Set(names)].map((request) => {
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
    workflows: installed === version ? workflowCatalog(version) : undefined,
    runtime,
    source,
    candidates,
    styles,
    components,
  };
}

// File review is strictly local. The ordinary registry loader can fall back to the docs site.
export async function review(file: string, runtime: CliFramework, version: string) {
  const syntax: UsageSyntax =
    runtime === "react" ? "jsx" : runtime === "elements" ? "html" : runtime;
  const extension = extname(file).toLowerCase();
  if (
    !(
      syntax === "jsx" ? [".tsx", ".jsx"] : syntax === "html" ? [".html", ".htm"] : ["." + syntax]
    ).includes(extension)
  )
    throw Error("Incompatible source file");
  const root = new URL("../", import.meta.resolve(mcpPackageName + "/registry-loader"));
  const load = (path: string) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
  const pkg = load("package.json");
  if (pkg.name !== mcpPackageName || pkg.version !== version) throw Error("MCP version mismatch");
  const index: RegistryIndex = load("registry/index.json");
  const bytes = readFileSync(file);
  const result = await checkUsage(
    {
      loadIndex: async () => index,
      loadComponent(name) {
        // Only registry names may select files. Missing bundled records must stop review.
        if (!index.components.some((entry) => entry.name === name))
          return Promise.reject(Error("Unknown component"));
        return Promise.resolve(load("registry/" + name + ".json"));
      },
    },
    { code: bytes.toString("utf8"), syntax },
  );
  return {
    sha256: createHash("sha256").update(bytes).digest("hex"),
    syntax,
    warnings: result.warnings.map(({ code, line, message }) => ({
      code,
      line,
      target:
        code === "WUI014" && message.endsWith(": positive tabindex.") ? "tabindex" : undefined,
    })),
    unresolved: (result.limitations ?? []).map(({ line, message }) => ({
      line,
      reason: message.startsWith("Verify <")
        ? "accessible-name"
        : message.startsWith("Dynamic")
          ? "dynamic"
          : message.startsWith("Spread")
            ? "spread"
            : "manual",
    })),
  };
}
