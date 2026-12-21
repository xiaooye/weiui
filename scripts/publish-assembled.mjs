// Publishes the packages `packages/ui` assembled (run after the build), the UI package first and
// its companions after it, each only if its version is not on the registry yet, then tags the
// release `<name>@<version>`. Nothing else in the workspace is published: the `@weiui/*` units are
// private build inputs.
//
//   node scripts/publish-assembled.mjs             publish (CI: npm trusted publishing, provenance)
//   node scripts/publish-assembled.mjs --dry-run   show what would be published; changes nothing
//   node scripts/publish-assembled.mjs --otp=123456   a manual publish with two-factor auth
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { assembledPackages, root } from "./lib/assembled.mjs";

const args = process.argv.slice(2);
if (args.some((arg) => arg !== "--dry-run" && !/^--otp=\d+$/.test(arg)))
  throw new Error("Expected --dry-run or --otp=<digits>.");
const dryRun = args.includes("--dry-run");
const otp = args.find((arg) => arg.startsWith("--otp="))?.slice(6);

function run(command, argv, { allowFailure = false, env = process.env } = {}) {
  const windowsNpm = command === "npm" && process.platform === "win32";
  const result = spawnSync(
    windowsNpm ? process.execPath : command,
    windowsNpm
      ? [join(dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"), ...argv]
      : argv,
    { cwd: root, encoding: "utf8", env },
  );
  if (result.error) throw result.error;
  if (result.status !== 0 && !allowFailure) {
    const details = result.stderr || result.stdout || "no output";
    throw new Error(
      `${command} ${argv[0]} failed:\n${otp ? details.replaceAll(otp, "[redacted]") : details}`,
    );
  }
  return result;
}

const packages = assembledPackages();
const order = [...packages].sort((a, b) => (a.role === "main" ? -1 : b.role === "main" ? 1 : 0));
const version = packages[0].version;
if (version === "0.0.0")
  throw new Error(
    "The version is 0.0.0: run `pnpm changeset version` (or merge the release PR) first.",
  );
for (const pkg of packages) {
  if (pkg.version !== version)
    throw new Error(
      `${pkg.name} is ${pkg.version}, the release is ${version}: rebuild packages/ui`,
    );
  const hash = createHash("sha256").update(readFileSync(pkg.tarball)).digest("hex");
  if (hash !== pkg.tarballSha256)
    throw new Error(`Tarball checksum mismatch for ${pkg.name}. Rebuild packages/ui.`);
}

// Check every name before the first write. A network or access failure is not a missing version.
const pending = order.filter((pkg) => {
  const spec = `${pkg.name}@${pkg.version}`;
  const existing = run("npm", ["view", spec, "version", "--json"], { allowFailure: true });
  if (existing.status === 0 && JSON.parse(existing.stdout) === pkg.version) {
    console.log(`${spec} is already published`);
    return false;
  }
  if (existing.status !== 0 && /^(?:npm (?:error|ERR!) )?code E404$/im.test(existing.stderr))
    return true;
  throw new Error(`Could not verify registry status for ${spec}. No packages published.`);
});

const tag = version.includes("-") ? "next" : "latest";
for (const pkg of pending) {
  const flags = ["--access", "public", "--tag", tag];
  if (process.env.CI) flags.push("--provenance");
  if (dryRun) flags.push("--dry-run");
  console.log(`$ npm publish "${pkg.tarball}" ${flags.join(" ")}`);
  run("npm", ["publish", pkg.tarball, ...flags], {
    env: otp && !dryRun ? { ...process.env, npm_config_otp: otp } : process.env,
  });
}

const main = order[0];
const gitTag = `${main.name}@${version}`;
if (pending.length && !dryRun) {
  const ref = run("git", ["rev-parse", "-q", "--verify", `refs/tags/${gitTag}`], {
    allowFailure: true,
  });
  if (ref.status === 1) {
    run("git", ["tag", gitTag]);
    console.log(`New tag: ${gitTag}`);
  } else if (ref.status !== 0) throw new Error(`Could not verify tag ${gitTag}`);
} else console.log(dryRun && pending.length ? `Would tag ${gitTag}` : "Nothing to publish.");
