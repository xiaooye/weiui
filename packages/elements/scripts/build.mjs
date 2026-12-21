// Builds `dist`: the JavaScript without comments (it is what pages download), the declarations
// with them (they are what editors show), and the Custom Elements Manifest the generator wrote.
import { spawnSync } from "node:child_process";
import { copyFileSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { minify } from "terser";

const root = fileURLToPath(new URL("..", import.meta.url));
rmSync(new URL("../dist", import.meta.url), { recursive: true, force: true });
for (const flags of ["--removeComments --declaration false", "--emitDeclarationOnly"]) {
  // Through the shell, where the package manager put `tsc` on the PATH.
  const run = spawnSync(`tsc -p tsconfig.build.json ${flags}`, {
    cwd: root,
    stdio: "inherit",
    shell: true,
  });
  if (run.status !== 0) process.exit(run.status ?? 1);
}
// Compact the shared render paths and the entries that share the visual runtime. Keep ESM boundaries
// and class names intact while compressing the per-entry code and shared implementation.
for (const file of [
  "runtime/visual.js",
  "runtime/element.js",
  "runtime/render.js",
  "runtime/patch.js",
  ...readdirSync(join(root, "dist")).filter((f) => f.endsWith(".js")),
]) {
  const path = join(root, "dist", file);
  const source = readFileSync(path, "utf8");
  if (!file.startsWith("runtime/") && !source.includes("./runtime/visual.js")) continue;
  const { code } = await minify(source, {
    module: true,
    keep_classnames: true,
    compress: { passes: 3 },
    format: { preserve_annotations: true },
  });
  if (!code) throw Error(`Empty Elements module ${file}`);
  writeFileSync(path, `${code}\n`);
}
copyFileSync(
  new URL("../custom-elements.json", import.meta.url),
  new URL("../dist/custom-elements.json", import.meta.url),
);
