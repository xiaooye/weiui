#!/usr/bin/env node
// Keeps AI coding agents from starting the full test suites.
//
// The whole `pnpm verify` (about 25 minutes) and the full browser run (ten projects, about 60
// minutes) are a milestone gate: they run once, before the push to `main` (CLAUDE.md, Required
// checks, "When to run what"). Agents kept running them before every commit and burned hours. A
// rule in prose did not stop that, so this script is the mechanism: in an agent session, outside
// CI, a full run is refused with exit code 3 and a message that says what to run instead.
//
//   node scripts/full-run-gate.mjs <name>      e.g. verify, test:browser
//   import { fullRunGate } from "./full-run-gate.mjs"
//
// DECISION, in this order:
//   1. CI is truthy (GitHub Actions sets CI=true): allowed. CI has to run everything.
//   2. WUI_FULL_RUN=owner: allowed. Only the repository owner, asking in the conversation,
//      authorises it; an agent must never set it itself.
//   3. An agent session is detected: refused, exit 3, explanation on stderr.
//   4. Otherwise (a person in their own terminal): allowed, nothing printed.
//
// DETECTION looks at variables that say "this process runs inside an agent session". A variable
// counts when it is empty-free and not "0"/"false". The list is deliberately short and specific:
//   AI_AGENT                   the cross-tool convention (set by this machine's host too)
//   CLAUDECODE, CLAUDE_CODE_ENTRYPOINT   Claude Code, in every shell it starts
//   CODEX_SANDBOX, CODEX_SANDBOX_NETWORK_DISABLED, CODEX_CI, CODEX_THREAD_ID
//                              Codex CLI session markers. NOT CODEX_HOME (a config directory a
//                              person sets in their profile) and NOT CODEX_MAX_LOG_LEVEL (a
//                              setting, seen on this machine).
//   CURSOR_AGENT               Cursor's agent terminal
//   GEMINI_CLI                 Gemini CLI
//   OPENCODE                   opencode
//   AIDER_*                    any Aider variable. Trade-off: Aider documents its settings as
//                              AIDER_* variables a person may export in a profile, and it sets no
//                              session marker of its own, so a person with AIDER_MODEL in their
//                              profile is refused too and must pass the owner switch. Refusing
//                              wrongly costs one variable; allowing wrongly costs an hour.
// Other CLAUDE_* variables are not used: some are settings a person may export.
import { pathToFileURL } from "node:url";

export const OWNER_SWITCH = "WUI_FULL_RUN";

const AGENT_VARIABLES = [
  "AI_AGENT",
  "CLAUDECODE",
  "CLAUDE_CODE_ENTRYPOINT",
  "CODEX_SANDBOX",
  "CODEX_SANDBOX_NETWORK_DISABLED",
  "CODEX_CI",
  "CODEX_THREAD_ID",
  "CURSOR_AGENT",
  "GEMINI_CLI",
  "OPENCODE",
];
const AGENT_PREFIXES = ["AIDER_"];

function set(value) {
  return value !== undefined && value !== "" && !/^(?:0|false)$/i.test(value);
}

/** The names (never the values) of the agent variables set in `env`. */
export function agentVariables(env = process.env) {
  return Object.keys(env).filter(
    (key) =>
      set(env[key]) &&
      (AGENT_VARIABLES.includes(key) || AGENT_PREFIXES.some((prefix) => key.startsWith(prefix))),
  );
}

/** `{ allowed, agent }`: whether a full run named `name` may start, and which variables said "agent". */
export function checkFullRun(env = process.env) {
  const agent = agentVariables(env);
  if (set(env.CI)) return { allowed: true, agent };
  if (env[OWNER_SWITCH] === "owner") return { allowed: true, agent };
  return { allowed: agent.length === 0, agent };
}

/** Allows the run or ends the process with exit code 3 and an explanation on stderr. */
export function fullRunGate(name, env = process.env) {
  const { allowed, agent } = checkFullRun(env);
  if (allowed) return;
  console.error(
    [
      `full-run-gate: \`${name}\` is a full run and is refused in an AI agent session (exit 3).`,
      `Detected by: ${agent.join(", ")}.`,
      "",
      "The whole `pnpm verify` (about 25 minutes) and the full browser run (about 60 minutes) run",
      "once, when a milestone closes and before the push to `main`. They are not a pre-commit check.",
      "Run what the change can affect instead:",
      "  - pnpm test:browser:affected   (browser projects chosen from the change; includes touch)",
      "  - `typecheck` and the tests of the packages you changed (pnpm --filter <package> ...)",
      "  - the check:* scripts that read what you changed (see CLAUDE.md, Required checks)",
      "  - pnpm lint, pnpm check:exemptions, pnpm check:boundaries",
      'See CLAUDE.md, Required checks, "When to run what". Say in your report what ran and what did not.',
      "",
      `Only when the repository owner has explicitly asked, in the conversation, for this full run:`,
      `set ${OWNER_SWITCH}=owner for that one command. Do not set it on your own.`,
    ].join("\n"),
  );
  process.exit(3);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fullRunGate(process.argv[2] ?? "a full run");
}
