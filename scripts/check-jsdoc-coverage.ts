import { join } from "node:path";
import { Project } from "ts-morph";

const project = new Project({
  tsConfigFilePath: join(process.cwd(), "tsconfig.base.json"),
  skipAddingFilesFromTsConfig: true,
});

project.addSourceFilesAtPaths([
  "packages/react/src/components/**/*.tsx",
  "packages/react/src/headless/**/*.ts",
]);

let total = 0;
let documented = 0;
const missing: string[] = [];

for (const file of project.getSourceFiles()) {
  for (const iface of file.getInterfaces()) {
    if (!iface.isExported()) continue;
    if (!iface.getName().endsWith("Props")) continue;
    for (const prop of iface.getProperties()) {
      total++;
      // A `@remarks` block alone is its description too, as the documentation reads it.
      const hasDoc = prop
        .getJsDocs()
        .some(
          (d) =>
            d.getDescription().trim().length > 0 ||
            d.getTags().some((tag) => tag.getTagName() === "remarks" && tag.getCommentText()),
        );
      if (hasDoc) documented++;
      else
        missing.push(
          `${file.getFilePath()}:${prop.getStartLineNumber()} ${iface.getName()}.${prop.getName()}`,
        );
    }
  }
}

const coverage = total === 0 ? 100 : (documented / total) * 100;
console.log(`JSDoc coverage on Props: ${documented}/${total} (${coverage.toFixed(1)}%)`);
if (coverage < 95) {
  console.log(`\n${missing.length} undocumented props:`);
  // biome-ignore lint/suspicious/useIterableCallbackReturn: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  missing.slice(0, 30).forEach((m) => console.log(`  ${m}`));
  if (missing.length > 30) console.log(`  ...and ${missing.length - 30} more`);
  process.exit(1);
}
