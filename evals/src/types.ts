/**
 * The shape of an eval task (`evals/tasks/<id>.json`) and of what the grader reports.
 */
export type Runtime = "react" | "vue" | "svelte" | "elements";

export const CATEGORIES = [
  "single-component",
  "composition",
  "a11y-trap",
  "theming",
  "migration",
  "runtime",
  "refuse",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** The agent-kit files a condition may give the agent. */
export const KIT_FILES = ["agents", "claude", "cursor", "copilot"] as const;
export type KitFile = (typeof KIT_FILES)[number];

export interface Context {
  /** Which agent-kit files the workspace holds (`weiui agent-kit --agents …`). */
  kit: KitFile[];
  /** Whether the WeiUI MCP server is connected. */
  mcp: boolean;
}

/** An element of the accessibility tree, by role and accessible name, and optionally its state. */
export interface Selector {
  role: string;
  /** The exact accessible name. */
  name?: string;
  /** A pattern for the accessible name (JS RegExp source, case-insensitive). */
  nameMatches?: string;
  checked?: boolean | "mixed";
  expanded?: boolean;
  selected?: boolean;
  disabled?: boolean;
  /** `aria-invalid`. */
  invalid?: boolean;
  /** The value of a text field, or the text of anything else. */
  value?: string;
  /** How many there are; default: exactly one for `expect`. */
  count?: number;
}

export type Step =
  | { expect: Selector }
  | { expectNone: Selector }
  | { click: Selector }
  | { hover: Selector }
  | { fill: { target: Selector; text: string } }
  | { press: string; ctrl?: boolean; meta?: boolean; shift?: boolean; alt?: boolean }
  | { tab: number }
  | { type: string }
  | { expectFocus: Selector }
  | { expectText: string }
  | { expectRootClass: string }
  | { expectNoRootClass: string }
  | { expectNoText: string };

export interface PatternRule {
  /** A JS RegExp source, matched against every produced source file. */
  pattern: string;
  flags?: string;
  /** Why: shown when the rule fails. */
  why: string;
}

export interface Acceptance {
  /** Type-check against the built packages. Default: true (false for Svelte, which has no checker here). */
  typecheck?: boolean;
  /** `check-usage` finds nothing. Default: true for React. */
  usage?: boolean;
  /** No `[WeiUI WUI…]` diagnostic and no console error while mounting and running the scenario. Default true. */
  diagnostics?: boolean;
  /** Default true each: no raw colors, no physical properties, imports from public entries only. */
  rawColors?: boolean;
  physical?: boolean;
  imports?: boolean;
  /** Names that must be imported or used as tags. */
  mustUse?: string[];
  mustNotUse?: string[];
  mustMatch?: PatternRule[];
  mustNotMatch?: PatternRule[];
  /** Bare packages the solution may import besides the runtime and WeiUI's. */
  allowImports?: string[];
  /** Role-based interaction, run in jsdom through the scenarios' driver. */
  scenario?: Step[];
}

export interface Task {
  id: string;
  category: Category;
  runtime: Runtime;
  /** The prompt as a user would write it. */
  prompt: string;
  /** The context of the task's default condition. */
  context: Context;
  /** Files the workspace starts with (migration tasks: the old code). Path to text. */
  starter?: Record<string, string>;
  /** The file the grader mounts (`App.tsx`, `App.ts`, `App.svelte`, `index.html`). */
  entry: string;
  acceptance: Acceptance;
  /** What each check guards, in a line, for the people who read the set. */
  notes?: string;
}

export interface CheckResult {
  /** `typecheck`, `usage`, `diagnostics`, `rawColors`, `physical`, `imports`, `mustUse`, … `scenario`. */
  id: string;
  pass: boolean;
  weight: number;
  detail: string;
}

export interface TaskResult {
  task: string;
  category: Category;
  runtime: Runtime;
  /** Passed weight over total weight, 0…1. 1 means every check passed. */
  score: number;
  checks: CheckResult[];
  /** The dev-mode diagnostics codes that fired. */
  diagnostics: string[];
}
