// `weiui add` as someone who installed from npm runs it: the packed CLI, in a scratch project with
// the packed packages installed, prints a file to paste; that file must type-check against the
// packed library.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { packageDir, repoRoot } from "./assemble.mjs";

const built = join(packageDir, "dist", "tarballs", "index.json");

/** The code `add` prints: what stands between its header and its closing "More:" line. */
function codeOf(output) {
  const lines = output.trimEnd().split("\n");
  const start = lines.indexOf("") + 1;
  const end = lines.findLastIndex((line) => line.startsWith("More: "));
  return `${lines.slice(start, end).join("\n").trim()}\n`;
}

test("the packed CLI's add prints code that type-checks", {
  skip: !existsSync(built),
}, async () => {
  const { consumer } = await import(
    pathToFileURL(join(repoRoot, "scripts", "lib", "assembled.mjs")).href
  );
  const project = consumer({ name: "cli-add", optionalPeers: false, companions: true });
  const cli = project.packages.find((pkg) => pkg.role === "cli");
  const manifest = JSON.parse(
    readFileSync(join(project.nodeModules, cli.name, "package.json"), "utf8"),
  );
  const bin = join(project.nodeModules, cli.name, Object.values(manifest.bin)[0]);
  const run = (...args) =>
    spawnSync(process.execPath, [bin, "add", ...args], { cwd: project.dir, encoding: "utf8" });

  const files = [];
  for (const [name, framework, extension] of [
    ["Button", "react", "tsx"],
    ["Dialog", "react", "tsx"],
    ["Select", "react", "tsx"],
    ["Tabs", "react", "tsx"],
    ["Dialog", "elements", "ts"],
    ["Badge", "elements", "ts"],
  ]) {
    const result = run(name, "--framework", framework);
    assert.equal(result.status, 0, `add ${name} --framework ${framework}: ${result.stderr}`);
    assert.match(result.stdout, new RegExp(`import "${project.main.name}/css";`));
    assert.doesNotMatch(result.stdout, /@weiui\//);
    const file = join(project.dir, `add-${framework}-${name}.${extension}`);
    writeFileSync(file, codeOf(result.stdout));
    files.push(file);
  }
  const unknown = run("Buton", "--framework", "react");
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /Did you mean Button\?/);

  const ts = createRequire(join(repoRoot, "package.json"))("typescript");
  const program = ts.createProgram(files, {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts"],
    types: [],
  });
  const errors = ts
    .getPreEmitDiagnostics(program)
    .map(
      (d) =>
        `${d.file ? `${d.file.fileName.split("/").pop()}: ` : ""}${ts.flattenDiagnosticMessageText(d.messageText, " ")}`,
    );
  assert.deepEqual(errors, []);
});
