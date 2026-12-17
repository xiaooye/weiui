import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const before = {
  window: globalThis.window,
  document: globalThis.document,
  customElements: globalThis.customElements,
};
await import(pathToFileURL(join(root, "packages/core/dist/index.js")));
await import(pathToFileURL(join(root, "packages/core/dist/ai/index.js")));
await import(pathToFileURL(join(root, "packages/elements/dist/index.js")));
for (const key of Object.keys(before))
  if (globalThis[key] !== before[key]) throw new Error(`SSR import mutated globalThis.${key}`);
console.log("Core + Elements Node import safety: OK");
