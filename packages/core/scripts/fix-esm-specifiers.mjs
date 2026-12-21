import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { minify } from "terser";
import { buildEsm } from "../../../scripts/lib/compile.mjs";

// Keep the per-module ESM graph, declaration docs and source maps. Only freshly emitted
// JavaScript is compacted. Keep pure annotations for the consuming application's bundler.
const require = createRequire(import.meta.url);
await buildEsm(fileURLToPath(new URL("../", import.meta.url)), {
  key: [require("terser/package.json").version, await readFile(new URL(import.meta.url), "utf8")],
  async emit(file, code) {
    const name = basename(file);
    const map = `${file}.map`;
    const result = await minify(
      { [name]: code },
      {
        module: true,
        compress: { passes: 3 },
        format: { preserve_annotations: true, comments: "some" },
        sourceMap: { content: await readFile(map, "utf8"), filename: name, url: `${name}.map` },
      },
    );
    if (!result.code || typeof result.map !== "string")
      throw Error(`Incomplete Core emit for ${name}`);
    await Promise.all([writeFile(file, `${result.code}\n`), writeFile(map, result.map)]);
  },
});
