#!/usr/bin/env tsx
/* `pnpm evals:compare <results-a> <results-b>`: what changed between two graded runs (their `results` folders). */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { compareRuns } from "./report.js";
import type { TaskResult } from "./types.js";

const read = (dir: string): TaskResult[] =>
  readdirSync(resolve(dir))
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(resolve(dir), name), "utf8")) as TaskResult);

const [a, b] = process.argv.slice(2);
if (!a || !b) {
  console.error("usage: evals:compare <results-before> <results-after>");
  process.exit(2);
}
const { text, regressions } = compareRuns(read(a), read(b));
console.log(text);
process.exit(regressions.length > 0 ? 1 : 0);
