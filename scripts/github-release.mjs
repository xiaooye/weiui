// Publish the release on GitHub only after npm serves all three exact archives.
// The tag name, version and asset names come from the verified CI manifest.
// The revision is an argument: in a workflow_run, GITHUB_SHA is main's newest commit instead.
//
//   node scripts/github-release.mjs <revision the archives were built from>
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { assembledPackages } from "./lib/assembled.mjs";

const packages = assembledPackages();
const main = packages.find((pkg) => pkg.role === "main");
const { GITHUB_REPOSITORY: repository, RUNNER_TEMP: temp } = process.env;
const sha = process.argv[2];
if (!main || !repository || !temp || !/^[a-f0-9]{40}$/.test(sha ?? "")) {
  throw new Error("Expected the release manifest, a revision and the GitHub Actions environment");
}
const { version } = main;
const tag = `${main.name}@${version}`;
const prerelease = version.includes("-");
const channel = prerelease ? "next" : "latest";
// npm can accept every upload minutes before the new versions and tags are visible.
// Share one wait budget across the release. Only registry reads are retried.
const registryDeadline = Date.now() + 10 * 60_000;
const sums = [];
for (const pkg of packages) {
  const archive = readFileSync(pkg.tarball);
  const integrity = `sha512-${createHash("sha512").update(archive).digest("base64")}`;
  const url = `https://registry.npmjs.org/${encodeURIComponent(pkg.name)}`;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (response.ok) {
      const manifest = await response.json();
      const published = manifest.versions?.[version];
      if (published && published.dist.integrity !== integrity) {
        throw new Error(`Registry integrity mismatch for ${pkg.name}@${version}`);
      }
      if (published && manifest["dist-tags"]?.[channel] === version) break;
    }
    const remaining = registryDeadline - Date.now();
    if (remaining <= 0) {
      throw new Error(
        `Registry not ready for ${pkg.name}@${version} on ${channel} after 10 minutes`,
      );
    }
    if (attempt === 1 || attempt % 6 === 0) {
      console.log(
        `Waiting for npm to serve ${pkg.name}@${version} on ${channel} (HTTP ${response.status})`,
      );
    }
    await delay(Math.min(10_000, remaining));
  }
  sums.push(`${pkg.tarballSha256}  ${basename(pkg.tarball)}`);
}

const gh = (...args) => execFileSync("gh", args, { encoding: "utf8" }).trim();
const base = `repos/${repository}`;
const refs = JSON.parse(gh("api", `${base}/git/matching-refs/tags/${tag}`));
const existing = refs.find((entry) => entry.ref === `refs/tags/${tag}`);
if (existing && existing.object.sha !== sha) throw new Error(`${tag} points to another revision`);
if (!existing) {
  gh("api", `${base}/git/refs`, "-f", `ref=refs/tags/${tag}`, "-f", `sha=${sha}`);
}
const checksums = join(temp, "SHA256SUMS");
writeFileSync(checksums, `${sums.join("\n")}\n`);
const assets = [...packages.map((pkg) => pkg.tarball), checksums];
const releases = JSON.parse(gh("api", `${base}/releases?per_page=100`));
const current = releases.find((release) => release.tag_name === tag);
if (current) {
  if (current.draft) throw new Error(`Review the existing draft for ${tag}`);
  for (const path of assets) {
    const digest = `sha256:${createHash("sha256").update(readFileSync(path)).digest("hex")}`;
    if (!current.assets.some((asset) => asset.name === basename(path) && asset.digest === digest))
      throw new Error(`Missing or different release asset: ${basename(path)}`);
  }
  console.log(current.html_url);
} else {
  console.log(
    gh(
      "release",
      "create",
      tag,
      "--verify-tag",
      "--title",
      `WeiUI ${version}`,
      "--generate-notes",
      ...(prerelease ? ["--prerelease"] : []),
      ...assets,
    ),
  );
}
