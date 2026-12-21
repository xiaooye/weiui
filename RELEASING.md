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

The owner authorizes the following sequence for this repository whenever completed work is handed off, including a request to push. Respect explicit limits such as branch only, no merge or no publication. This instruction governs agent actions. A branch push alone does not trigger npm publication.

1. Inspect the entire diff, pending changesets, open version PR, npm tags and target branch. Run the changed checks before committing and `pnpm verify` at delivery. Require full browser coverage for the delivery inputs through the CI matrix or its verified reuse of equivalent results. Run the full browser suite locally if coverage is missing. The standing instruction authorizes the owner switch for those individual commands.
2. Push a branch, open or update its PR and wait for applicable checks. Merge the verified head through the repository rules. Check CI and production deployment on the resulting main commit. Stop on failure, changed release scope or a conflicting tag. Keep the existing retry and approval policies.
3. Inspect the full Changesets plan on main. With no pending package release, finish after deployment verification. Otherwise let Changesets refresh the version PR. Review the complete changelog and version, verify it includes all intended changes and confirm all three target versions are available. Merge the checked version PR before publishing. Do not hand-edit three manifests or publish a feature branch.
4. Follow Publish on that exact main revision. Verify the three npm versions, integrity, distribution tags, GitHub Release and assets. Use the [production documentation procedure](#production-documentation) to update published facts and check the deployed site. A docs refresh without package changes needs no additional version.

This authorization does not cover bypassing required checks, changing DNS or Cloudflare rules, buying services or modifying unrelated accounts.

## Local 0.1.0 candidate

The two initial minor changesets for the private assembly workspace combine into **one** change from 0.0.0 to 0.1.0. Keep internal unit versions private. From the original unversioned branch, run `pnpm run version` once on a local candidate branch. The script runs the installed `biome` executable directly after versioning. This replaces Changesets’ automatic formatter invocation, which asks pnpm for a missing executable named `@biomejs/biome`. Inspect the two consumed notes, the assembly version, the changelog and the lockfile diff. When the assembly already says 0.1.0, reuse that commit. A second versioning pass would consume unrelated pending work.

Run the affected checks and use the three archives listed in `packages/ui/dist/tarballs/index.json`. Check the installed CLI version, MCP initialization, registry metadata, site version, and exact companion dependencies against the assembly version. Verify peers against [VERSIONING.md](VERSIONING.md). Reuse the same archives by checksum for the consumer matrix and [candidate gates](docs/milestones/0.1.0/candidate.md). Store reports outside the candidate tree. A local candidate creates no tag and authorizes no publication. Keep a versioned branch off main until the first publication is approved and coordinated. Automated publishing starts with later version changes on main when no changesets remain.

Before first publication, roll back by returning consumers to their prior lockfiles and archive checksums. Keep the candidate commit and evidence for comparison. Fixes require a new candidate identity.

## First publish (once, by hand)

The first assembly on main needs a manual npm publish. The workflow detects an absent package manifest in the first parent and keeps automatic publishing off for this first version. The next version PR can be prepared independently.

1. **Confirm scope access.** Verify that your npm account can publish to the `wx-dev` organization.
2. **Merge the reviewed release PR.** Verify the release commit, including the three package versions and passing browser report. Use a merge commit to preserve the reviewed head and tree. Wait for main CI and the production Worker check to pass. Leave any subsequent Changesets PR open for review.
3. **Use the verified archives.** From the exact main merge commit, download the `verified-npm` artifact from its successful CI run into an empty `packages/ui/dist/tarballs` directory. Verify the artifact digest and the three SHA-256 hashes in `index.json`. Confirm all names and versions before publishing.
4. **Log in.** `npm login` (the account with two-factor authentication). Check: `npm whoami` prints that account.
5. **Dry run.** `node scripts/publish-assembled.mjs --dry-run`. Check: it lists `npm publish … wx-dev-ui-0.1.0.tgz`, then `-mcp-0.1.0`, then `-cli-0.1.0`, each with `--tag latest`, and ends with `Would tag @wx-dev/ui@0.1.0`.
6. **Publish.** `node scripts/publish-assembled.mjs --otp=<code from your authenticator>` (if the code expires between packages, run it again: it skips what is already published). Check: `npm view @wx-dev/ui@0.1.0 version`, `npm view @wx-dev/ui-mcp@0.1.0 version`, `npm view @wx-dev/ui-cli@0.1.0 version` each print `0.1.0`, and `npm view @wx-dev/ui dist-tags` shows `latest: '0.1.0'`. These first versions carry no provenance (it needs CI); every later one does.
7. **Tag and release.** Confirm the local tag points to the main merge commit. Push the version tag and run `scripts/github-release.mjs` with `GITHUB_REPOSITORY`, `GITHUB_SHA` and `RUNNER_TEMP` set for that revision. It checks npm integrity and dist-tags before creating a release and attaching the archives and checksums.
8. **Trusted publishing.** On npmjs.com, for each of the three packages: Settings → Trusted publishing → GitHub Actions, organization or user `xiaooye`, repository `weiui`, workflow `publish.yml`, no environment. Then, under Publishing access, choose "Require two-factor authentication and disallow tokens". Check: each package's settings page lists the trusted publisher.
9. **Confirm the release.** Match the three GitHub release assets and SHA256SUMS against the verified main artifact.
10. **Try it as a user**, in an empty folder: `npm init -y && npm install @wx-dev/ui react react-dom`, then `node -e "import('@wx-dev/ui/react').then(m => console.log(typeof m.Button))"` prints `object` or `function`; `npx @wx-dev/ui-cli --help` prints the commands.

Verify public availability before directing consumers to migrate to registry installs. Local rehearsals can install the three matched archives.

## Every later release

Use the [compatibility boundaries](VERSIONING.md#01x-compatibility-and-release-decisions) before selecting a bump. Link any relevant architecture decision, release note, migration and reversal in the change description. Keep an approved candidate immutable while preparing another release line. The 0.1.x development branch is independent of the first publication. The Changesets plan determines the release version independently of milestone numbering.

1. A pull request with a user-visible change adds a changeset: `pnpm changeset`, choose `@wx-dev/ui`, `patch` / `minor` / `major`, and one or two sentences for the changelog. (The `@weiui/*` packages are ignored: name `@wx-dev/ui` even for a CLI or MCP change.)
2. Merged to `main`, the Publish workflow updates the "chore: version packages" pull request. Check its version and changelog.
3. Merge the reviewed version PR. CI builds and validates the packages on Linux and Windows and runs all browser shards. The successful main run supplies its Linux archives to `publish.yml`. Publishing requires a version change relative to the first parent and no pending changesets. The workflow uses npm trusted publishing with provenance. Stable versions use `latest` and prereleases use `next`.
4. Check all three npm versions and the GitHub Release at `@wx-dev/ui@<version>`. After verifying the registry's SHA-512 integrity and distribution tags, the workflow attaches the archives and `SHA256SUMS` to the release. A conflicting tag, draft or asset needs review. A rerun uses the source run's archives while they remain available for 14 days.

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
