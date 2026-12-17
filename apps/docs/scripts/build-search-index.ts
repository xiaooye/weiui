import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { publicText } from "@weiui/core/distribution";

// This folder is an ES-module scope (see package.json here: the other build scripts import
// ESM-only `@weiui/core`), while `src/lib` is CommonJS under tsx: take the export from either shape.
const mod = await import("../src/lib/search-index");
const { writeSearchIndex } = (mod as unknown as { default?: typeof mod }).default ?? mod;

const out = join(process.cwd(), "public", "search-index.json");
writeSearchIndex(out);
// Search results show the published names, as the pages do.
writeFileSync(out, publicText(readFileSync(out, "utf8")));
console.log("Wrote search index:", out);
