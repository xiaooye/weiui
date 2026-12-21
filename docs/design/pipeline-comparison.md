# Pipeline comparison (G-0 / PIPE-13)

Source review: 2026-12-20 UTC. The upstream files below are the public default-branch configurations observed on that date. This records configured behavior, without measuring upstream job duration or observing completed runs. Local baseline observations and the current WeiUI design live in [pipeline.md](pipeline.md).

## Original comparison

The December 17 engineering comparison covered ten libraries. Five names survive in the historical execution plan (G-0, `docs/archive/SUBAGENT-PLAN.history.md:191`), also present in commit `52cf38cf`, `SUBAGENT-PLAN.md:96`. G-0 names Base UI, MUI, React Aria, Primer, and Ant Design.

The original ten-row comparison could not be recovered. The historical plan's engineering-gap section (line 163) says six of the eleven engineering gaps were in the original comparison document, which had not been received. A search of the tracked documentation and relevant historical Markdown commits (`git log --all -G '工程化差距|对照 10 个|对比过的那 10' -- '*.md'` and targeted `git grep` in `78bf1b97` and `52cf38cf`) found references to it but no full table. The April 16 component parity audit names reference libraries for a different comparison, so membership in the December 17 list cannot be inferred from that audit.

**Unresolved names:** five of ten. All five slots have unknown library identities until the original engineering comparison is recovered. Only the five named entries are investigated below.

## What the five libraries do

### Base UI — mui/base-ui

- **Selection:** the contribution guide supports filtering local JSDOM and Chromium runs by component name. The CircleCI configuration runs its regular suites independently, with a short benchmark subset; its React Compiler workflow is restricted to master. A dependency-aware PR file selector was not established from these sources.
- **Cache:** its CI delegates dependency installation to the shared MUI code-infra orb. The visible packed benchmark baseline cache includes the baseline commit in its key. The older checkout cache block is commented out.
- **Layers and CI:** separate CircleCI jobs cover lint, generated files, types, JSDOM, Chromium, regression, end-to-end, package and docs verification. The workflow also has separate React-version runs.

Sources: [CircleCI configuration](https://github.com/mui/base-ui/blob/master/.circleci/config.yml), [contribution guide](https://github.com/mui/base-ui/blob/master/CONTRIBUTING.md).

### MUI — mui/material-ui

- **Selection:** the CircleCI unit job conditionally invokes internal-scripts validation when the last commit touching that directory is HEAD. The GitHub Actions development job excludes localization-bot changes. These are targeted conditions; the source does not establish a repository-wide affected-task rule.
- **Cache:** GitHub Actions restores the pnpm store and Next's compiler cache (OS, lockfile and docs source hashes, with fallback prefixes). CircleCI also has a packed benchmark baseline cache keyed to the base commit.
- **Layers and CI:** CircleCI separates static/generated-file checks, types, unit, browser, regression, E2E and benchmarks. Its Chromium, WebKit and Firefox browser commands are explicit. GitHub Actions checks development scripts across Linux, Windows and macOS, and has a separate preview-package job.

Sources: [CircleCI configuration](https://github.com/mui/material-ui/blob/master/.circleci/config.yml), [GitHub Actions CI](https://github.com/mui/material-ui/blob/master/.github/workflows/ci.yml).

### React Aria — adobe/react-spectrum

- **Selection:** CircleCI's unit jobs distribute test files by historical timing. They enumerate the package test files, so this is load balancing rather than changed-file selection. A dependency-aware changed-file selector was not established from the workflow.
- **Cache:** installation jobs save the checked-out and installed repository under keys incorporating the commit, cache version and React version. Downstream jobs restore the corresponding snapshot. API comparison and Storybook jobs pass generated output through CircleCI workspaces.
- **Layers and CI:** the commit workflow contains separate installation, SSR, unit, build, browser, lint and API jobs. The file also defines independent consumer builds against packages staged in Verdaccio. React-version-specific unit and SSR jobs are defined.

Source: [CircleCI configuration](https://github.com/adobe/react-spectrum/blob/main/.circleci/config.yml).

### Primer — primer/react

- **Selection:** the GitHub workflow runs format-diff and has a filtered documentation-generation build. Its Turbo graph declares upstream build dependencies for builds and type checks. The CI workflow runs on pull requests and merge-queue requests as well as pushes. A general changed-file check planner was not established from these files.
- **Cache:** GitHub Actions caches npm dependencies and Turbo output, using OS, job, React version and run identifiers in the Turbo archive key, with a matching prefix fallback. Turbo's graph declares build output directories. A task whose inputs match can reuse its output across runs.
- **Layers and CI:** format, type checks, React-version-specific jobs, generated component metadata and export sizes have separate CI work. The contributor guide describes accessibility and visual browser checks, and recording timing reports as artifacts for evaluation of future duration-based sharding.

Sources: [GitHub Actions CI](https://github.com/primer/react/blob/main/.github/workflows/ci.yml), [Turbo graph](https://github.com/primer/react/blob/main/turbo.json), [verification guide](https://github.com/primer/react/blob/main/contributor-docs/testing.md).

### Ant Design — ant-design/ant-design

- **Selection:** the workflow has a main-branch-only condition on the CommonJS module validation in the `test-lib-es` matrix. The ES module work and source suites have their own paths through the workflow. It cancels superseded runs. A general file-impact selector was not established from this file.
- **Cache:** the build job archives ES and CommonJS output by commit. The dist archive includes the run and attempt identifiers. The dist consumer job depends on the build and restores that attempt's artifact cache. The ES/CommonJS matrix includes its own compilation command.
- **Layers and CI:** lint, Node, React-version DOM matrices, compiled output and package-content checks are separate. The DOM and distribution suites use different shard matrices. Coverage artifacts from the DOM shards feed a downstream gate that explicitly requires the source jobs to succeed.

Source: [GitHub Actions verification workflow](https://github.com/ant-design/ant-design/blob/master/.github/workflows/test.yml).

## Decisions for WeiUI

Compare the observed upstream configuration with [the local workflow](../../.github/workflows/ci.yml), [the check input table](../../scripts/lib/checks.mjs), and [the Turbo graph](../../turbo.json).

| Practice                        | Decision and applicability                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependency-aware task selection | Keep the current planner and Turbo's input graph. Base UI's local component filter and MUI's narrow CI condition give rapid feedback, while WeiUI also propagates affected workspace and cross-runtime inputs and derives lockfile impact. The MUI HEAD-only condition would miss changes earlier in a multi-commit PR and is unsuitable for a merge-base planner.                    |
| Reuse by declared task inputs   | Keep Turbo's task cache and the per-check success cache. Primer's persisted Turbo cache is a direct precedent for using CI's cache store. WeiUI currently saves Turbo output on main, restores compatible output for PRs, and keeps the cold candidate verification. Keep dependency and Next compiler archives separate from evidence of successful checks.                          |
| Layer by dependency and cost    | Retain the PR affected-work job, independent lint, the required verification matrix, and browser shards. Base UI and MUI use distinct static and runtime jobs. Ant Design's compiled-distribution dependency demonstrates why output consumers must read the producer's actual build. WeiUI's existing post-build checks and pack-output reuse already cover that dependency locally. |
| Balance browser work            | [CI timings](pipeline.md#ci-g-4) showed that the heaviest Chromium shard used 2.3 times as many worker-minutes as the lightest. Split Chromium into eight shards and keep Firefox and WebKit at four each. Compare elapsed time and coverage in the merged report.                                                                                                                    |
| Different event scopes          | Keep current PR and full-candidate policies. The master-only upstream exceptions are specific to their compatibility matrices. Reducing WeiUI's browser, runtime, or package gates requires its own coverage and cost evidence.                                                                                                                                                       |

No new CI service, remote cache account, second dependency graph or whole-worktree archive is needed for these decisions. The existing configuration's first cloud-run evidence and the comparable cold/warm measurements remain tracked in [the pipeline](pipeline.md) and the [milestone candidate tasks](../milestones/0.1.0/candidate.md).
