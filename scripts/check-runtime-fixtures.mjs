import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
for (const runtime of ["react", "vue", "solid", "svelte", "elements"]) {
  const source = await readFile(
    join(
      root,
      `fixtures/runtimes/${runtime}/main.${runtime === "vue" ? "vue" : runtime === "svelte" ? "svelte" : runtime === "elements" ? "html" : "tsx"}`,
    ),
    "utf8",
  );
  if (!source.includes(`@weiui/${runtime}`))
    throw new Error(`${runtime} fixture does not consume its public package surface`);
}
console.log("Runtime consumption fixtures: OK");
