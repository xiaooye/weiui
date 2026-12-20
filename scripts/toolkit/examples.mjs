import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { project } from "../blocks/export.mjs";

export function writeExamples(index, out) {
  const locks = new Map();
  for (const { name, runtime, locale, version, sha256 } of index.examples) {
    const dir = join(out, "examples", name, runtime, locale);
    const files = project(name, runtime, locale);
    const record = JSON.parse(files["block.json"]);
    if (version !== index.version || record.sha256 !== sha256)
      throw Error("Package changed during export");
    mkdirSync(dir, { recursive: true });
    for (const [key, value] of Object.entries(files))
      writeFileSync(join(dir, key), value, { flag: "wx" });
    const pkg = JSON.parse(files["package.json"]);
    const signature = JSON.stringify([sha256, pkg.dependencies, pkg.devDependencies]);
    const lock = join(dir, "pnpm-lock.yaml");
    if (locks.has(signature)) writeFileSync(lock, locks.get(signature), { flag: "wx" });
    else {
      // Resolve once per unique dependency set, even when generated in a workspace.
      execFileSync(
        "pnpm",
        ["install", "--ignore-workspace", "--offline", "--ignore-scripts", "--lockfile-only"],
        { cwd: dir, stdio: "pipe" },
      );
      locks.set(signature, readFileSync(lock));
    }
  }
}
