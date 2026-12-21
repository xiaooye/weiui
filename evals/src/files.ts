import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export interface SourceFile {
  /** Relative to the solution directory, with `/`. */
  path: string;
  abs: string;
  text: string;
}

const EXTENSIONS = /\.(?:tsx?|jsx?|mjs|css|html|vue|svelte)$/;
/** What the agent kit and tooling put in a workspace: not part of the solution. */
const IGNORED =
  /^(?:node_modules|\.claude|\.cursor|\.github|\.git|\.weiui|dist)(?:\/|$)|^(?:AGENTS|CLAUDE)\.md$|\.d\.ts$|^(?:vite|vitest|tsconfig).*$/;

/** The source files of a produced solution (or a reference one), skipping the kit's own. */
export function readSolution(dir: string): SourceFile[] {
  if (!existsSync(dir)) return [];
  const out: SourceFile[] = [];
  const walk = (current: string, prefix: string) => {
    for (const name of readdirSync(current).sort()) {
      const relative = prefix === "" ? name : `${prefix}/${name}`;
      if (IGNORED.test(relative)) continue;
      const abs = join(current, name);
      if (statSync(abs).isDirectory()) walk(abs, relative);
      else if (EXTENSIONS.test(name))
        out.push({ path: relative, abs, text: readFileSync(abs, "utf8").replace(/\r\n/g, "\n") });
    }
  };
  walk(dir, "");
  return out;
}
