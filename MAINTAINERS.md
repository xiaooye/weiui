# Review responsibilities

The following paths mirror the [ownership routing file](.github/CODEOWNERS). The repository owner has not confirmed individual maintainers, teams, a private conduct contact or an escalation delegate. The routing entries remain comments until that confirmation and a check of repository access. No automatic review assignment is claimed.

| Area                        | Paths                                                                                        | Review focus                                              |
| --------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Portable contracts          | `packages/core/`, `packages/a11y/`, `packages/scenarios/`                                    | State, names, cancellation, generated specification       |
| Native rendering            | `packages/react/`, `packages/vue/`, `packages/svelte/`, `packages/elements/`                 | Idiomatic events, form ownership and server rendering     |
| Visual system               | `packages/css/`, `packages/tokens/`, `packages/icons/`                                       | Theme, target size, reflow and contrast                   |
| Composition and agent tools | `packages/composer-engine/`, `packages/genui/`, `packages/cli/`, `packages/mcp/`, `evals/`   | Public metadata, safe content and export parity           |
| Documentation               | `apps/docs/`, `docs/`                                                                        | Both locales, links, agent endpoints, decision references |
| Delivery                    | `packages/ui/`, `packages/browser-tests/`, `scripts/`, `.github/`, `.changeset/`, root files | Compatibility, provenance, gates and release approval     |

For shared work request review from each affected area. Record the decision, evidence and pending questions in the task sheet. One maintainer coordinates generated output and release baselines. Security reports follow [the private process](SECURITY.md). Confirm names and permissions before activating CODEOWNERS, then validate its patterns and keep this table in sync.
