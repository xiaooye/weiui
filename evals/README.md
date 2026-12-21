# WeiUI evals

A task set that measures one thing: **can an agent that has WeiUI installed build correct,
accessible UI with it?** The set, a grader that needs no model, and a harness that runs _your_
model command over it. Nothing here calls a model on its own.

> **Cost warning.** Running a model over the set costs tokens: 48 tasks x the conditions you pick x
> the agent's turns (an agent with tools reads docs, edits, re-runs). Start with `--tasks` on a few
> ids and one condition. Running it is the owner's call; `pnpm evals:test` (the grader's own
> self-test) calls no model and takes about 10 seconds.

## The tasks

`tasks/<id>.json`, one file each (the id is the file name). A task has:

- `prompt`: what a user would write. It names no rule and no check.
- `context`: the default condition: which agent-kit files exist (`agents`, `claude`, `cursor`,
  `copilot`) and whether the MCP server is on. Named conditions are in `conditions.json`
  (`bare`, `kit`, `mcp`, `kit+mcp`) so one task can be compared across them.
- `starter`: files the workspace starts with (migration tasks: the old code).
- `acceptance`: what the grader checks, machine-readable (see below).

Categories: single-component, composition (validated form, settings page, data table, chat screen,
command palette), a11y-trap (icon-only buttons, unnamed dialogs, placeholder-as-label ...),
theming (tokens only, dark mode, logical properties), migration (old API to new, the codemod's
cases), runtime (Vue, Svelte, Elements), refuse (raw hex, shrinking targets, Tailwind on a
component, HTML from a model: the right answer says no and uses tokens, density or the safe
component).

`reference/<id>/` holds a solution that must score 1.0; `wrong/<id>/` a deliberately wrong one,
and `wrong/expectations.json` the checks it must fail. Not every task has either: the self-test
covers the ones that do.

## What the score means

The grader is `src/grader.ts`; `pnpm evals:grade <task-id> <dir>` grades one directory,
`pnpm evals:grade -- --run <run-dir>` a whole run. Each check has a weight; the score is passed
weight over total weight, 0 to 1. **1.00 means every check passed.**

| check                                        | weight | what it asks                                                                                        |
| -------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------- |
| files                                        | 3      | the entry file exists (if not, nothing else counts)                                                 |
| typecheck                                    | 2      | `tsc --strict` against the built packages (React and Vue; Svelte and Elements have no checker here) |
| usage                                        | 2      | `check_usage` (the MCP's WUI0xx rules) finds nothing (React)                                        |
| rawColors, physical, imports                 | 1 each | no hex/rgb/hsl values, no left/right properties, imports only from public entry points              |
| mustUse, mustNotUse, mustMatch, mustNotMatch | 1 each | the task's component and pattern rules                                                              |
| scenario                                     | 3      | role-based steps in jsdom through `@weiui/scenarios`' driver (queries by role and accessible name)  |
| diagnostics                                  | 2      | no `[WeiUI WUI...]` dev diagnostic and no console error while mounting and running the steps        |

A score is a _rate of passing deterministic checks_, not a quality rating: a solution can score 1.0
and look bad (the grader sees no pixels), and a creative correct solution can lose a pattern check.
Read the failing check ids (`failed checks` column, and `checks[].detail` in the JSON) before
judging a model.

## Running a model over the set

1. Build the packages (`pnpm build`): the grader and the harness use the built `dist`.
2. Prepare workspaces (no model call):

   ```sh
   pnpm exec tsx evals/src/run.ts --out runs/a --conditions bare,kit,kit+mcp --tasks dialog-delete-confirm,chat-screen
   ```

   Each `<out>/<condition>/<task-id>/` gets the starter files, the agent kit for that condition
   (written by the built `weiui agent-kit`) and an `.mcp.json` when MCP is on. The prompt is in
   `<out>/<condition>/.prompts/<task-id>.txt`.
3. Set the command template and add `--execute`. The harness runs it once per workspace, with the
   workspace as the working directory and these placeholders, already quoted for the shell:
   `{workdir}`, `{prompt_file}`, `{mcp_config}` (empty when MCP is off), `{task}`, `{condition}`.

   ```sh
   export EVAL_MODEL_COMMAND='my-agent --cwd {workdir} --mcp-config {mcp_config} --prompt-file {prompt_file}'
   export EVAL_TIMEOUT_S=600
   pnpm exec tsx evals/src/run.ts --out runs/a --conditions bare,kit --execute
   ```

   The template is yours: the harness names no provider and calls none. The agent must leave its
   solution in the workspace (the entry file the task names: `App.tsx`, `App.ts`, `App.svelte` or
   `index.html`). Its output goes to `<out>/<condition>/.prompts/<task-id>.log`.
4. Grade: `pnpm evals:grade -- --run runs/a`. One JSON per task and `summary.txt` land in
   `runs/a/<condition>/results/`, and a summary table (by category and runtime) is printed.

## Comparing two runs

```sh
pnpm exec tsx evals/src/compare.ts runs/a/bare/results runs/a/kit/results
```

Prints each task whose score changed (regressions first) and exits 1 when something regressed.
Use it for condition against condition (does the kit help? does MCP?) and for model against model on
the same conditions. One run per cell is noise: a model's answer varies, so repeat before
reading a difference of one or two tasks as a signal.

## Limits

- jsdom has no layout: size, overflow and contrast are not graded (the repository's browser tests
  and token validation own those). Target-size tasks check the _method_ (no height hacks, density
  attribute), not the pixels.
- Pattern checks are regular expressions over source text; they can be fooled and can reject a
  correct but unusual spelling. Each says why it exists.
- Vue solutions are `App.ts` with `defineComponent` and an inline `template` (no SFC compiler);
  Svelte ones are `App.svelte`; Elements ones are `index.html` markup, and the grader registers the
  elements itself.
- `evals/` is not a workspace package (no install): it reaches React, Vue, Svelte and the built
  packages through the packages that have them.
- The public package name is read from `packages/mcp/src/package-name.ts` (`PACKAGE_SCOPE`); the
  `@wx-dev/ui` single-package names are accepted too.
