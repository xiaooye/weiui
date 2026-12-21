#!/usr/bin/env node
// `pnpm check:generated`: every generated runtime component is what its Core blueprint gives, and
// none was edited by hand. Runs the four generators (`packages/<runtime>/scripts/generate.ts
// --check`) side by side instead of one after another: each is the same full check it was, so the
// verdict is the same; only the wall time changes. Most of a generator's time is one Biome
// process per generated file (docs/design/pipeline.md, "check:generated").
//
//   node scripts/check-generated.mjs            the four at once
//   node scripts/check-generated.mjs --serial   one after another (to measure)
//   node scripts/check-generated.mjs vue react  only these runtimes
//
// Prints each generator's output under its name and one line per runtime with its time; exits 1
// when any generator fails.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RUNTIMES = ["vue", "svelte", "react", "elements"];
const tsx = createRequire(join(ROOT, "package.json")).resolve("tsx/cli");

const args = process.argv.slice(2);
const serial = args.includes("--serial");
const chosen = args.filter((arg) => !arg.startsWith("--"));
const unknown = chosen.filter((name) => !RUNTIMES.includes(name));
if (unknown.length > 0) {
  console.error(`check-generated: unknown runtime ${unknown.join(", ")} (${RUNTIMES.join(", ")})`);
  process.exit(2);
}
const runtimes = chosen.length > 0 ? chosen : RUNTIMES;

function generate(runtime) {
  const started = Date.now();
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [tsx, join("packages", runtime, "scripts", "generate.ts"), "--check"],
      { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] },
    );
    let output = "";
    child.stdout.on("data", (chunk) => {
      output += chunk;
    });
    child.stderr.on("data", (chunk) => {
      output += chunk;
    });
    const done = (code) =>
      resolve({ runtime, code, output, seconds: (Date.now() - started) / 1000 });
    child.on("error", (error) => {
      output += String(error);
      done(1);
    });
    child.on("close", (code) => done(code ?? 1));
  });
}

const started = Date.now();
const results = [];
if (serial) for (const runtime of runtimes) results.push(await generate(runtime));
else results.push(...(await Promise.all(runtimes.map(generate))));

for (const { runtime, code, output } of results) {
  const text = output.trimEnd();
  if (text) console.log(`── ${runtime}${code === 0 ? "" : ` (exit ${code})`}\n${text}`);
}
for (const { runtime, code, seconds } of results)
  console.log(`${code === 0 ? "ok  " : "FAIL"} ${runtime.padEnd(9)} ${seconds.toFixed(1)}s`);
console.log(
  `check:generated: ${runtimes.length} generator(s) ${serial ? "one after another" : "side by side"}, ${((Date.now() - started) / 1000).toFixed(1)}s`,
);
process.exitCode = results.every(({ code }) => code === 0) ? 0 : 1;
