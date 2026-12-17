// Publishes the packages `packages/ui` assembled (run after the build), the UI package first and
// its companions after it, each only if its version is not on the registry yet, then tags the
// release `<name>@<version>`. Nothing else in the workspace is published: the `@weiui/*` units are
// private build inputs.
//
//   node scripts/publish-assembled.mjs             publish (CI: npm trusted publishing, provenance)
//   node scripts/publish-assembled.mjs --dry-run   show what would be published; changes nothing
//   node scripts/publish-assembled.mjs --otp=123456   a manual publish with two-factor auth
import { spawnSync } from "node:child_process";
import { assembledPackages, root } from "./lib/assembled.mjs";

const dryRun = process.argv.includes("--dry-run");
const otp = process.argv.find((arg) => arg.startsWith("--otp="))?.slice(6);

function run(command, { allowFailure = false } = {}) {
  const result = spawnSync(command, { cwd: root, encoding: "utf8", shell: true });
  if (result.status !== 0 && !allowFailure)
    throw new Error(`${command} failed:\n${result.stderr || result.stdout}`);
  return result;
}

const packages = assembledPackages();
const order = [...packages].sort((a, b) => (a.role === "main" ? -1 : b.role === "main" ? 1 : 0));
const version = packages[0].version;
if (version === "0.0.0")
  throw new Error(
    "The version is 0.0.0: run `pnpm changeset version` (or merge the release PR) first.",
  );
for (const pkg of packages)
  if (pkg.version !== version)
    throw new Error(
      `${pkg.name} is ${pkg.version}, the release is ${version}: rebuild packages/ui`,
    );

const tag = version.includes("-") ? "next" : "latest";
let published = 0;
for (const pkg of order) {
  const existing = run(`npm view "${pkg.name}@${pkg.version}" version`, { allowFailure: true });
  if (existing.status === 0 && existing.stdout.trim() === pkg.version) {
    console.log(`${pkg.name}@${pkg.version} is already published`);
    continue;
  }
  const flags = [
    "--access public",
    "--provenance",
    `--tag ${tag}`,
    dryRun ? "--dry-run" : "",
    otp ? `--otp=${otp}` : "",
  ]
    .filter(Boolean)
    .join(" ");
  // Provenance needs a CI identity; a manual first publish runs without it.
  const command = `npm publish "${pkg.tarball}" ${process.env.CI ? flags : flags.replace("--provenance", "")}`;
  console.log(`$ ${command}`);
  run(command);
  published++;
}

const main = order[0];
const gitTag = `${main.name}@${version}`;
if (published > 0 && !dryRun) {
  if (run(`git rev-parse -q --verify "refs/tags/${gitTag}"`, { allowFailure: true }).status !== 0)
    run(`git tag "${gitTag}"`);
  console.log(`New tag: ${gitTag}`);
} else console.log(dryRun ? `Would tag ${gitTag}` : "Nothing to publish.");
