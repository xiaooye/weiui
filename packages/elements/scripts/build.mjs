// Builds `dist`: the JavaScript without comments (it is what pages download), the declarations
// with them (they are what editors show), then the Custom Elements Manifest.
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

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
await import("./manifest.mjs");
