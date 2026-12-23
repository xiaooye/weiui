import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { bundledDocs } from "../docs-source.js";
import { type CliFramework, detectFramework, parseFramework } from "../framework.js";
import {
  aiReference,
  compactBlock,
  componentsReference,
  mainBlock,
  rulesReference,
  skillBody,
  skillDescription,
  verifyReference,
} from "./content.js";
import { applyPlan, type PlannedFile, planBlock, planOwned } from "./write.js";

export const KIT_AGENTS = ["agents", "claude", "cursor", "copilot"] as const;
export type KitAgent = (typeof KIT_AGENTS)[number];

export interface AgentKitOptions {
  /** Default: `weiui.config.json`'s, else detected from `package.json`. */
  framework?: CliFramework;
  /** Whose files to write; default all of them. */
  agents?: readonly KitAgent[];
  /** Plan only: change nothing on disk. */
  dryRun?: boolean;
}

/** `agents,claude` or `cursor` as a list; an unknown name is an error. */
export function parseAgents(value: string | undefined): KitAgent[] | undefined {
  if (value === undefined) return undefined;
  const names = value
    .split(",")
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);
  const bad = names.filter((name) => !(KIT_AGENTS as readonly string[]).includes(name));
  if (bad.length > 0 || names.length === 0)
    throw new Error(`Unknown agent "${bad.join(", ") || value}". Use: ${KIT_AGENTS.join(", ")}`);
  return names as KitAgent[];
}

function frameworkOf(cwd: string, given?: CliFramework): CliFramework {
  if (given) return given;
  const config = join(cwd, "weiui.config.json");
  if (existsSync(config)) {
    const parsed = parseFramework(
      (JSON.parse(readFileSync(config, "utf8")) as { framework?: string }).framework,
    );
    if (parsed) return parsed;
  }
  const detected = detectFramework(cwd);
  if (!detected)
    throw new Error(
      "Could not detect a WeiUI runtime. Re-run with --framework react|vue|svelte|elements.",
    );
  return detected;
}

const mdcHead = (framework: CliFramework) => {
  const globs = {
    react: '"**/*.tsx", "**/*.jsx", "**/*.css"',
    vue: '"**/*.vue", "**/*.ts", "**/*.css"',
    svelte: '"**/*.svelte", "**/*.ts", "**/*.css"',
    elements: '"**/*.html", "**/*.ts", "**/*.css"',
  }[framework];
  return `---\ndescription: WeiUI components: look them up, label and name everything, tokens and logical properties only\nglobs: [${globs}]\nalwaysApply: false\n---\n\n`;
};

/**
 * Plans (and, unless `dryRun`, writes) the kit's files: `AGENTS.md`, `CLAUDE.md`,
 * `.cursor/rules/weiui.mdc`, `.github/copilot-instructions.md` and the Claude skill folder
 * `.claude/skills/weiui/`. Safe to run again: see `write.ts`.
 */
export function runAgentKit(cwd: string, options: AgentKitOptions = {}): PlannedFile[] {
  const framework = frameworkOf(cwd, options.framework);
  const agents = options.agents ?? KIT_AGENTS;
  const plan: PlannedFile[] = [];
  if (agents.includes("agents")) plan.push(planBlock(cwd, "AGENTS.md", mainBlock(framework)));
  if (agents.includes("claude")) {
    plan.push(planBlock(cwd, "CLAUDE.md", compactBlock(framework)));
    const head = `---\nname: weiui\ndescription: ${skillDescription(framework)}\n---\n\n`;
    const dir = ".claude/skills/weiui";
    plan.push(planOwned(cwd, `${dir}/SKILL.md`, skillBody(framework), head));
    const index = bundledDocs().get("index.md") ?? "# Components\n";
    plan.push(
      planOwned(cwd, `${dir}/references/rules.md`, rulesReference()),
      planOwned(cwd, `${dir}/references/components.md`, componentsReference(index)),
      planOwned(cwd, `${dir}/references/verify.md`, verifyReference(framework)),
      planOwned(cwd, `${dir}/references/ai-components.md`, aiReference(framework)),
    );
  }
  if (agents.includes("cursor"))
    plan.push(
      planBlock(cwd, ".cursor/rules/weiui.mdc", compactBlock(framework), mdcHead(framework)),
    );
  if (agents.includes("copilot"))
    plan.push(planBlock(cwd, ".github/copilot-instructions.md", compactBlock(framework)));
  if (!options.dryRun) applyPlan(cwd, plan);
  return plan;
}

/** One line per file, the way the commands print a run. */
export function describePlan(plan: readonly PlannedFile[], dryRun: boolean): string[] {
  const verb: Record<PlannedFile["status"], [string, string]> = {
    created: ["Created", "Would create"],
    updated: ["Updated", "Would update"],
    appended: ["Added a WeiUI block to", "Would add a WeiUI block to"],
    unchanged: ["Unchanged:", "Unchanged:"],
    skipped: ["Skipped", "Would skip"],
  };
  return plan.map((file) => {
    const [done, would] = verb[file.status];
    const lines = file.content.split("\n").length - 1;
    return `${dryRun ? would : done} ${file.path}${file.status === "skipped" ? ` (${file.note})` : file.status === "unchanged" ? "" : ` (${lines} lines)`}`;
  });
}
