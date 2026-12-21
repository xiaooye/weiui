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
9. **Merge the release pull request.** The Publish workflow runs `verify`, then `pnpm release`, which finds `0.1.0` published and prints `already published` three times. Check: the workflow is green.
10. **Try it as a user**, in an empty folder: `npm init -y && npm install @wx-dev/ui react react-dom`, then `node -e "import('@wx-dev/ui/react').then(m => console.log(typeof m.Button))"` prints `object` or `function`; `npx @wx-dev/ui-cli --help` prints the commands.

Verify public availability before directing consumers to migrate to registry installs. Local rehearsals can install the three matched archives.

## Every later release

Use the [compatibility boundaries](VERSIONING.md#01x-compatibility-and-release-decisions) before selecting a bump. Link any relevant architecture decision, release note, migration and reversal in the change description. Keep an approved candidate immutable while preparing another release line. The 0.1.x development branch is independent of the first publication. A completed milestone does not trigger a release.

1. A pull request with a user-visible change adds a changeset: `pnpm changeset`, choose `@wx-dev/ui`, `patch` / `minor` / `major`, and one or two sentences for the changelog. (The `@weiui/*` packages are ignored: name `@wx-dev/ui` even for a CLI or MCP change.)
2. Merged to `main`, the Publish workflow updates the "chore: version packages" pull request. Check its version and changelog.
3. Merge it. The workflow runs `pnpm verify`, then `pnpm release`: builds, packs, publishes the three tarballs with npm trusted publishing and provenance (`latest` tag; a prerelease version such as `0.3.0-next.1` goes to the `next` tag), and pushes the tag `@wx-dev/ui@<version>`. Check: `npm view @wx-dev/ui dist-tags` and the "Provenance" badge on the package page.

Prereleases: `pnpm changeset pre enter next`, release as above (versions `x.y.z-next.n` on the `next` tag), `pnpm changeset pre exit` before the stable release.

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
