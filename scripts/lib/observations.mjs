// Read two archives produced by the existing shots project. Never modify the inputs.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));

export function archive(directory) {
  const env = read(join(directory, "environment.json"));
  const { commit, fingerprint, family, fixtures, ...platform } = env;
  const files = new Map();
  const folder = join(directory, env.runtime);
  if (existsSync(folder))
    for (const file of readdirSync(folder, { recursive: true }).sort()) {
      const [fixture, variant, name, ...rest] = file.split(/[\\/]/);
      if (name !== "states.json" || rest.length) continue;
      for (const { label, file: png } of read(join(folder, file))) {
        if (!/^\d+\.png$/.test(png)) throw new Error("Invalid shot filename");
        const path = join(folder, fixture, variant, png);
        const key = [env.runtime, fixture, variant, label].join(" / ");
        if (files.has(key)) throw new Error("Ambiguous state: " + key);
        files.set(key, {
          path,
          sha256: createHash("sha256").update(readFileSync(path)).digest("hex"),
        });
      }
    }
  const perf = join(directory, "performance.json");
  const samples = existsSync(perf) ? read(perf) : null;
  if (samples && !isDeepStrictEqual(samples.env, env))
    throw new Error("Performance inputs differ from archive: " + directory);
  return { directory, commit, fingerprint, platform, family, fixtures, files, samples };
}

export const comparable = (a, b, key) =>
  isDeepStrictEqual(a.platform, b.platform) &&
  isDeepStrictEqual(a.fixtures[key]?.[0], b.fixtures[key]?.[0]) &&
  a.family[key] === b.family[key];
export const keys = (a, b) => [...new Set([...a, ...b])].sort();

// Decode changed PNGs in an empty local canvas. Use exact pixels, without masks.
export async function visualChanges(a, b) {
  const rows = [];
  let browser, page;
  try {
    for (const key of keys(a.files.keys(), b.files.keys())) {
      const before = a.files.get(key),
        after = b.files.get(key);
      const row = { key, before, after };
      rows.push(row);
      if (!before || !after) {
        row.status = before ? "removed" : "added";
        continue;
      }
      if (!comparable(a, b, key.split(" / ")[1])) {
        row.status = "incomparable";
        continue;
      }
      if (before.sha256 === after.sha256) {
        row.status = "same";
        row.pixels = 0;
        continue;
      }
      if (!browser) {
        const require = createRequire(
          new URL("../../packages/browser-tests/package.json", import.meta.url),
        );
        browser = await require("@playwright/test").chromium.launch();
        page = await browser.newPage();
      }
      Object.assign(
        row,
        await page.evaluate(
          async (urls) => {
            const [left, right] = await Promise.all(
              urls.map(async (url) => {
                const image = new Image();
                image.src = url;
                await image.decode();
                const ctx = new OffscreenCanvas(image.width, image.height).getContext("2d");
                ctx.drawImage(image, 0, 0);
                return ctx.getImageData(0, 0, image.width, image.height);
              }),
            );
            const { width, height } = left;
            if (width !== right.width || height !== right.height)
              return {
                status: "resized",
                sizes: [
                  [width, height],
                  [right.width, right.height],
                ],
              };
            const prev = new Uint32Array(left.data.buffer),
              next = new Uint32Array(right.data.buffer);
            let x0 = width,
              y0 = height,
              x1 = -1,
              y1 = -1,
              pixels = 0;
            for (let i = 0; i < prev.length; i++)
              if (prev[i] !== next[i]) {
                const x = i % width,
                  y = Math.floor(i / width);
                pixels++;
                x0 = Math.min(x0, x);
                x1 = Math.max(x1, x);
                y0 = Math.min(y0, y);
                y1 = Math.max(y1, y);
              }
            return pixels
              ? { status: "changed", pixels, bounds: [x0, y0, x1, y1] }
              : { status: "same", pixels };
          },
          [before, after].map(
            (item) => "data:image/png;base64," + readFileSync(item.path, "base64"),
          ),
        ),
      );
    }
    return rows;
  } finally {
    await browser?.close();
  }
}
