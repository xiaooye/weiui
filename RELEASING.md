# Releasing

What is published: three npm packages, all built by `packages/ui` from the workspace's build output, on one version line.

| Package          | What                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------- |
| `@wx-dev/ui`     | the library: every runtime and layer as a subpath (`/react`, `/vue`, `/css`, `/core`, …) |
| `@wx-dev/ui-cli` | the command-line tool (command `weiui`)                                                  |
| `@wx-dev/ui-mcp` | the MCP server (command `weiui-mcp`)                                                     |

The `@weiui/*` workspace packages are private build units and are never published. The version lives in `packages/ui/package.json` and is moved by Changesets; the CLI and the MCP server are stamped with the same version and depend on that exact version of `@wx-dev/ui`. What a tarball holds is checked by `pnpm check:package` (part of `pnpm verify`); its file list must match `scripts/baselines/package-files.txt`.

The name is set in one place, `packages/ui/package.json`'s `"name"`. To rename: change that line, run `pnpm package:sync` (copies it into `packages/core/src/distribution.ts`, from which the docs, the CLI, the MCP server and the build take it), and run `pnpm verify`.

## Default delivery

By default, delivery includes full verification, merge and deployment. When package changes are pending, it also includes versioning and publication. Respect explicit limits on the delivery scope.

1. Inspect the entire diff, pending changesets, open version PR, npm tags and target branch. Run the changed checks before committing and `pnpm verify` at delivery. Require full browser coverage for the delivery inputs through the CI matrix or its verified reuse of equivalent results. Run the full browser suite locally if coverage is missing.
2. Push a branch, open or update its PR and wait for applicable checks. Merge the verified head through the repository rules. Check CI and production deployment on the resulting main commit. Stop on failure, changed release scope or a conflicting tag. Keep the existing retry and approval policies.
3. Inspect the full Changesets plan on main. With no pending package release, finish after deployment verification. Otherwise let Changesets refresh the version PR. Review the complete changelog and version, verify it includes all intended changes and confirm all three target versions are available. Merge the checked version PR before publishing. Do not hand-edit three manifests or publish a feature branch.
4. Follow Publish on that exact main revision. Verify the three npm versions, integrity, distribution tags, GitHub Release and assets. Use the [production documentation procedure](#production-documentation) to update published facts and check the deployed site. A docs refresh without package changes needs no additional version.

## Package releases

Configure npm trusted publishing for all three packages with GitHub owner `xiaooye`, repository `weiui` and workflow `publish.yml`. Keep the environment field empty.

Use the [compatibility boundaries](VERSIONING.md#01x-compatibility-and-release-decisions) before selecting a bump. Link any relevant architecture decision, release note, migration and reversal in the change description. Keep an approved candidate immutable while preparing another release line. The 0.1.x development branch is independent of the first publication. The Changesets plan determines the release version independently of milestone numbering.

1. A pull request with a user-visible change adds a changeset: `pnpm changeset`, choose `@wx-dev/ui`, `patch` / `minor` / `major`, and one or two sentences for the changelog. (The `@weiui/*` packages are ignored: name `@wx-dev/ui` even for a CLI or MCP change.)
2. Merged to `main`, the Publish workflow updates the "chore: version packages" pull request. Check its version and changelog.
3. Merge the reviewed version PR. CI builds and validates the packages on Linux and Windows and runs all browser shards or accepts their report for identical inputs. The successful main run supplies its Linux archives to `publish.yml`. The workflow publishes when the revision has no pending changesets and npm lacks its version of any of the three packages. It uses npm trusted publishing with provenance. Stable versions use `latest` and prereleases use `next`.
4. Check all three npm versions and the GitHub Release at `@wx-dev/ui@<version>`. After verifying the registry's SHA-512 integrity and distribution tags, the workflow attaches the archives and `SHA256SUMS` to the release. A conflicting tag, draft or asset needs review. A rerun uses the source run's archives while they remain available for 14 days.

Later commits on `main` do not hold back a release. The workflow checks out, publishes and tags the revision that passed CI, even if `main` has moved on. npm's provenance names the newest `main` commit when the Publish run started, so the release tag is the record of the source.

If the version commit fails CI, fix it in a pull request without a changeset: the next successful `main` run publishes that version. A fix with a changeset goes into the next version instead, and the failed one is never published.

Several revisions can carry the same unpublished version. They publish one at a time and the first one wins. The workflow refuses to finish a partial release from a different build or to publish below the newest version on npm. If a release job stops halfway, use **Re-run failed jobs** on that same Publish run.

Prereleases: `pnpm changeset pre enter next`, release as above (versions `x.y.z-next.n` on the `next` tag), `pnpm changeset pre exit` before the stable release.

## Production documentation

After all three packages reach npm's `latest` tag, build the docs on the released revision and run `node scripts/refresh-public-release.mjs`. Review the generated README counts and the version, timestamps and integrity values in `apps/docs/src/lib/published-release.json` and include that record in the docs update. A version PR alone leaves the previous published version in place. The docs build generates `/facts.json` from this record, the current Registry and the MCP tool list without contacting npm.

Cloudflare Workers Builds owns the `weiui` Worker. Its Git connection watches `main` with root `apps/docs`, build command `pnpm run cf:build` and deploy command `pnpm run cf:deploy`. Keep that connection enabled. Each production build writes the Workers Builds commit to `/weiui-build.json`. GitHub's production environment reports success after that revision appears at [ui.wei-dev.com](https://ui.wei-dev.com) and both language entry points respond.

If the site stays on an earlier revision, inspect the Worker build log and production branch. Retry the build in Cloudflare if necessary. Run **Worker deployment** on the current main revision to check the public result again. This check uses no Cloudflare credentials and issues no deployment commands.

## Dependency updates

Weekly npm updates have a 14-day cooldown. The Dependabot gate verifies the workspace and Worker. Only signed npm patch and minor updates on a matching main revision qualify for automatic squash merge. The merge workflow reads the completed gate, checks the PR author, repository, file list, npm preflight, checks and statuses, then passes the verified head SHA to GitHub. Major versions, workflow changes and unexpected files need review.

Run **Dependabot Auto Merge** manually on main as the repository owner to check the saved credential. Manual runs only verify the account and push permission. The merge step runs only after a successful **Dependabot Gate** for a pull request. It never checks out PR code or approves a PR. The existing main ruleset restricts updates to the owner and Dependabot. Use the authenticated merge endpoint with the verified head SHA so GitHub applies those rules to the actual caller. A policy rejection fails the job.

If main moves, wait for a new Dependabot rebase and gate. Check the current base SHA in the eligibility job name, the bot signature on each commit and the package preflight on the current PR head. Old successful runs do not qualify. See [GitHub’s Dependabot automation guide](https://docs.github.com/en/code-security/tutorials/secure-your-dependencies/automate-dependabot-with-actions).

Keep `DEPENDABOT_MERGE_TOKEN` restricted to this repository and the merge step. The repository owner's token needs permission to read PRs and merge them. The release workflow uses its own GitHub token for version PRs and OIDC for npm. Review and merge version PRs separately.

## A bad release

npm versions are immutable; fix forward, and steer users away from the bad one meanwhile.

1. Point `latest` back at the last good version, for each package the release published:

   ```bash
   npm dist-tag add @wx-dev/ui@<good> latest
   npm dist-tag add @wx-dev/ui-cli@<good> latest
   npm dist-tag add @wx-dev/ui-mcp@<good> latest
   ```

   Check: `npm view @wx-dev/ui dist-tags`.
2. Deprecate the bad version, with what to do instead:

   ```bash
   npm deprecate @wx-dev/ui@<bad> "Broken: <what>. Use <good> or <fixed>."
   npm deprecate @wx-dev/ui-cli@<bad> "Released with a broken @wx-dev/ui; use <good> or <fixed>."
   npm deprecate @wx-dev/ui-mcp@<bad> "Released with a broken @wx-dev/ui; use <good> or <fixed>."
   ```

   Check: `npm view @wx-dev/ui@<bad> deprecated`.
3. Fix on `main` with a `patch` changeset and release it as usual; the new version becomes `latest`. If you moved `latest` back in step 1, check afterwards that it points at the fix.

For a leaked credential, revoke and rotate it immediately. Consult the registry’s current removal policy before taking any irreversible action.
