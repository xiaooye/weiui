import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Reads a file the site serves from `public/` (a build product: the Markdown twins, the registry,
 * the tokens, the offline docs) inside a route handler. On Cloudflare Workers there is no file
 * system to read: the files are the Worker's static assets, fetched through its `ASSETS` binding
 * (https://developers.cloudflare.com/workers/static-assets/binding/), and OpenNext hands the
 * binding over with `getCloudflareContext` (https://opennext.js.org/cloudflare/bindings). Under
 * `next start` there is no Cloudflare context and the file is read from `public/`.
 *
 * `undefined` when the file does not exist; any other failure is thrown.
 */
export async function readPublicAsset(path: string): Promise<string | undefined> {
  const assets = cloudflareAssets();
  if (assets !== undefined) {
    const response = await assets.fetch(new URL(path, "https://assets.local"));
    if (response.status === 404) return undefined;
    if (!response.ok) throw new Error(`${path}: the assets binding answered ${response.status}`);
    return await response.text();
  }
  try {
    return await readFile(join(process.cwd(), "public", ...path.split("/")), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

/** Like `readPublicAsset`, parsed; a missing file is an error naming it. */
export async function readPublicJson<T>(path: string): Promise<T> {
  const text = await readPublicAsset(path);
  if (text === undefined) throw new Error(`${path} is not on the site`);
  return JSON.parse(text) as T;
}

interface AssetsFetcher {
  fetch(input: URL): Promise<Response>;
}

/** The Worker's static assets, or `undefined` outside a Worker. */
function cloudflareAssets(): AssetsFetcher | undefined {
  try {
    return getCloudflareContext().env.ASSETS as AssetsFetcher | undefined;
  } catch {
    // No Cloudflare context: `next start`, `next build`, a test.
    return undefined;
  }
}
