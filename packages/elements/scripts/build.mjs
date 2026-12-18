// Builds `dist`: the JavaScript without comments (it is what pages download), the declarations
// with them (they are what editors show), and the Custom Elements Manifest the generator wrote.
import { spawnSync } from "node:child_process";
import { copyFileSync, rmSync } from "node:fs";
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
copyFileSync(
  new URL("../custom-elements.json", import.meta.url),
  new URL("../dist/custom-elements.json", import.meta.url),
);
