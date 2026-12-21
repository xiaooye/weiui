# Releasing

What is published: three npm packages, all built by `packages/ui` from the workspace's build output, on one version line.

| Package          | What                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------- |
| `@wx-dev/ui`     | the library: every runtime and layer as a subpath (`/react`, `/vue`, `/css`, `/core`, …) |
| `@wx-dev/ui-cli` | the command-line tool (command `weiui`)                                                  |
| `@wx-dev/ui-mcp` | the MCP server (command `weiui-mcp`)                                                     |

The `@weiui/*` workspace packages are private build units and are never published. The version lives in `packages/ui/package.json` and is moved by Changesets; the CLI and the MCP server are stamped with the same version and depend on that exact version of `@wx-dev/ui`. What a tarball holds is checked by `pnpm check:package` (part of `pnpm verify`); its file list must match `scripts/baselines/package-files.txt`.

The name is set in one place, `packages/ui/package.json`'s `"name"`. To rename: change that line, run `pnpm package:sync` (copies it into `packages/core/src/distribution.ts`, from which the docs, the CLI, the MCP server and the build take it), and run `pnpm verify`.

## Local 0.1.0 candidate

The two initial minor changesets for the private assembly workspace combine into **one** change from 0.0.0 to 0.1.0. Keep internal unit versions private. From the original unversioned branch, run `pnpm run version` once on a local candidate branch. The script runs the installed `biome` executable directly after versioning. This replaces Changesets’ automatic formatter invocation, which asks pnpm for a missing executable named `@biomejs/biome`. Inspect the two consumed notes, the assembly version, the changelog and the lockfile diff. When the assembly already says 0.1.0, reuse that commit. A second versioning pass would consume unrelated pending work.

Run the affected checks and use the three archives listed in `packages/ui/dist/tarballs/index.json`. Check the installed CLI version, MCP initialization, registry metadata, site version, and exact companion dependencies against the assembly version. Verify peers against [VERSIONING.md](VERSIONING.md). Reuse the same archives by checksum for the consumer matrix and [candidate gates](docs/milestones/0.1.0/candidate.md). Store reports outside the candidate tree. A local candidate creates no tag and authorizes no publication. Keep a versioned branch off main until the first publication is approved and coordinated. A push to main with no pending changesets is eligible for automated publishing.

Before first publication, roll back by returning consumers to their prior lockfiles and archive checksums. Keep the candidate commit and evidence for comparison. Fixes require a new candidate identity.

## First publish (once, by hand)

npm trusted publishing can only be set up for a package that exists, so the first version of each of the three names is published from your machine. Do it from the release pull request's branch, before merging it, so that the automated release finds everything already published.

1. **Scope.** On npmjs.com, make sure the `wx-dev` scope is yours: a user named `wx-dev` or an organization `wx-dev` you can publish to (create the organization, free plan, if not). Check: `npm access list packages @wx-dev` works once you are logged in (step 4).
2. **Release pull request.** For the unversioned workflow, merge the pull request that contains both initial minor changesets into `main`. The Publish workflow opens a pull request "chore: version packages" (branch `changeset-release/main`) that sets the version to `0.1.0` and writes `packages/ui/CHANGELOG.md`. Check: that pull request's diff shows only those two files and the consumed `.changeset/*.md` files. Do not merge it yet. If using the already versioned local branch, skip version generation and substitute that reviewed branch below. Reconcile the release PR against the verified candidate before publishing.
3. **Build and check on that branch.**

   ```bash
   git fetch origin
   git switch changeset-release/main
   pnpm install --frozen-lockfile
   pnpm verify
   ```

   Check: `pnpm verify` passes and prints `@wx-dev/ui@0.1.0: … files, … kB packed` (from `check:package`) for all three packages.
4. **Log in.** `npm login` (the account with two-factor authentication). Check: `npm whoami` prints that account.
5. **Dry run.** `node scripts/publish-assembled.mjs --dry-run`. Check: it lists `npm publish … wx-dev-ui-0.1.0.tgz`, then `-mcp-0.1.0`, then `-cli-0.1.0`, each with `--tag latest`, and ends with `Would tag @wx-dev/ui@0.1.0`.
6. **Publish.** `node scripts/publish-assembled.mjs --otp=<code from your authenticator>` (if the code expires between packages, run it again: it skips what is already published). Check: `npm view @wx-dev/ui@0.1.0 version`, `npm view @wx-dev/ui-mcp@0.1.0 version`, `npm view @wx-dev/ui-cli@0.1.0 version` each print `0.1.0`, and `npm view @wx-dev/ui dist-tags` shows `latest: '0.1.0'`. These first versions carry no provenance (it needs CI); every later one does.
7. **Tag.** `git push origin @wx-dev/ui@0.1.0` (the script created the tag). Check: the tag is on GitHub.
8. **Trusted publishing.** On npmjs.com, for each of the three packages: Settings → Trusted publishing → GitHub Actions, organization or user `xiaooye`, repository `weiui`, workflow `publish.yml`, no environment. Then, under Publishing access, choose "Require two-factor authentication and disallow tokens". Check: each package's settings page lists the trusted publisher.
9. **Merge the release pull request.** Check that CI verifies the published contents. If the next release already has changesets, Publish opens a new version PR for review. Leave it separate from the initial release.
10. **Try it as a user**, in an empty folder: `npm init -y && npm install @wx-dev/ui react react-dom`, then `node -e "import('@wx-dev/ui/react').then(m => console.log(typeof m.Button))"` prints `object` or `function`; `npx @wx-dev/ui-cli --help` prints the commands.

Verify public availability before directing consumers to migrate to registry installs. Local rehearsals can install the three matched archives.

## Every later release

Use the [compatibility boundaries](VERSIONING.md#01x-compatibility-and-release-decisions) before selecting a bump. Link any relevant architecture decision, release note, migration and reversal in the change description. Keep an approved candidate immutable while preparing another release line. The 0.1.x development branch is independent of the first publication. A completed milestone does not trigger a release.

1. A pull request with a user-visible change adds a changeset: `pnpm changeset`, choose `@wx-dev/ui`, `patch` / `minor` / `major`, and one or two sentences for the changelog. (The `@weiui/*` packages are ignored: name `@wx-dev/ui` even for a CLI or MCP change.)
2. Merged to `main`, the Publish workflow updates the "chore: version packages" pull request. Check its version and changelog.
3. Merge the reviewed version PR. CI builds and validates the packages on Linux and Windows and runs all browser shards. The successful main run supplies its Linux archives to `publish.yml`. Publishing requires a version change relative to the first parent and no pending changesets. The workflow uses npm trusted publishing with provenance. Stable versions use `latest` and prereleases use `next`.
4. Check all three npm versions and the GitHub Release at `@wx-dev/ui@<version>`. After verifying the registry's SHA-512 integrity and distribution tags, the workflow attaches the archives and `SHA256SUMS` to the release. A conflicting tag, draft or asset needs review. A rerun uses the source run's archives while they remain available for 14 days.

Prereleases: `pnpm changeset pre enter next`, release as above (versions `x.y.z-next.n` on the `next` tag), `pnpm changeset pre exit` before the stable release.

## Production documentation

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
