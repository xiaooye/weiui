import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, join } from "node:path";
import { defineConfig, type Plugin } from "vitest/config";
import { PACKAGES } from "./src/paths";

/*
 * The grader runs in Vitest's jsdom: Vite loads the solutions' TSX/Vue/Svelte, and this config
 * tells it where the packages a solution imports live. `evals/` is not a workspace package, so
 * it has no `node_modules`: a bare import from a solution (or from the grader) is resolved from
 * the package that has the dependency installed, and `@weiui/*` from the built `dist/` — the
 * files a consumer would get. CSS is not needed to test behavior and is left empty.
 */
const EMPTY = "\0weiui-evals:empty";
const HOME: Record<string, string> = {
  react: "react",
  "react-dom": "react",
  vue: "vue",
  svelte: "svelte",
};

function exportedFile(pkg: string, subpath: string): string | undefined {
  const manifest = join(PACKAGES, pkg, "package.json");
  if (!existsSync(manifest)) return undefined;
  const exports =
    (JSON.parse(readFileSync(manifest, "utf8")) as { exports?: Record<string, unknown> }).exports ??
    {};
  const entry = exports[subpath === "" ? "." : `./${subpath}`];
  const file =
    typeof entry === "string"
      ? entry
      : ((entry as { import?: string; default?: string } | undefined)?.import ??
        (entry as { default?: string } | undefined)?.default);
  return file ? join(PACKAGES, pkg, file) : undefined;
}

function resolveSolutions(): Plugin {
  return {
    name: "weiui-evals:resolve",
    enforce: "pre",
    async resolveId(source, importer, options) {
      const from = (importer ?? "").replace(/\\/g, "/");
      // Only code of the grader and of solutions: the packages resolve their own imports.
      if (/\/(?:packages|node_modules)\//.test(from) || source.startsWith("\0")) return null;
      if (/\.css(?:\?.*)?$/.test(source)) return EMPTY;
      if (source.startsWith(".") || isAbsolute(source)) return null;
      const name = source.startsWith("@wx-dev/ui/")
        ? `@weiui/${source.slice("@wx-dev/ui/".length)}`
        : source;
      const scoped = /^@weiui\/([^/]+)(?:\/(.*))?$/.exec(name);
      if (scoped) {
        if (scoped[1] === "css" || (scoped[1] === "tokens" && !scoped[2]?.endsWith(".json")))
          return EMPTY;
        return exportedFile(scoped[1] as string, scoped[2] ?? "") ?? null;
      }
      const home = HOME[name.split("/")[0] as string];
      if (home)
        return (
          (
            await this.resolve(name, join(PACKAGES, home, "package.json"), {
              ...options,
              skipSelf: true,
            })
          )?.id ?? null
        );
      return null;
    },
    load: (id) => (id === EMPTY ? "export default {};" : null),
  };
}

// `svelte` is installed for `packages/svelte`, not here: load its compiler from there.
const { compile, compileModule } = createRequire(join(PACKAGES, "svelte", "package.json"))(
  "svelte/compiler",
) as typeof import("svelte/compiler");

/** The Svelte compiler as a plugin of a few lines, as `packages/svelte/vitest.config.ts` has it. */
function svelte(): Plugin {
  return {
    name: "weiui-evals:svelte",
    transform(code, id, options) {
      const filename = id.split("?")[0] ?? id;
      const generate = options?.ssr ? "server" : "client";
      if (filename.endsWith(".svelte")) {
        const { js } = compile(code, { filename, generate, dev: true });
        return { code: js.code, map: js.map };
      }
      if (/\.svelte\.[jt]s$/.test(filename)) {
        const { js } = compileModule(code, { filename, generate, dev: true });
        return { code: js.code, map: js.map };
      }
      return undefined;
    },
  };
}

export default defineConfig({
  plugins: [resolveSolutions(), svelte()],
  resolve: { conditions: ["browser"] },
  esbuild: { jsx: "automatic" },
  test: {
    environment: "jsdom",
    // The grading entry is not a test: only `grade.ts` runs it (it sets EVAL_OUT).
    include: process.env.EVAL_OUT ? ["src/**/*.entry.ts"] : ["src/**/*.test.ts"],
    testTimeout: 120_000,
    server: { deps: { inline: [/svelte/] } },
  },
});
