import { componentFacts, nearest } from "../component-facts.js";
import { findMigration, migrationEntries, renderMigrationLine } from "../migration/index.js";
import { cliPackageName } from "../package-name.js";

export interface GetMigrationInput {
  /** An old prop, option or member name: `onChange`, `defaultExpanded`, `toast.error`. */
  old: string;
  /** Limit to one component or function (`Slider`, `useTooltip`). */
  component?: string;
}

/** What replaces an old name; says so when WeiUI never had the name and where to look instead. */
export function getMigration(input: GetMigrationInput): string {
  const found = findMigration(input.old, input.component);
  if (found.length > 0)
    return [
      `${found.length} rename${found.length === 1 ? "" : "s"} for ${input.old}`,
      ...found.map(renderMigrationLine),
      `apply to a project: npx ${cliPackageName} migrate <paths> --write`,
    ].join("\n");
  const names = [...new Set(migrationEntries().map((entry) => entry.old))];
  const close = nearest(input.old, names);
  const current = componentFacts(input.old)?.name;
  return [
    `No rename recorded for ${input.old}${input.component ? ` on ${input.component}` : ""}.`,
    ...(close ? [`closest old name: ${close}`] : []),
    ...(current
      ? [`${current} is a current component name: use get_component ${current}.`]
      : ["It may never have been a WeiUI name: get_component <Component> lists the real props."]),
  ].join("\n");
}
