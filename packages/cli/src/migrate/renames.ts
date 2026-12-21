import {
  type ImportRename,
  importRenames,
  type ManualChange,
  type MemberRename,
  manualChanges,
  memberRenames,
  type OptionRename,
  optionRenames,
  type PropRename,
  propRenames,
  type ValueRename,
  valueRenames,
} from "@weiui/mcp/migration";
import { packageName, publicModule } from "../package-name.js";

/**
 * The tables of names this release changes live in `@weiui/mcp` (`src/migration/renames.ts`): the
 * codemod and the `get_migration` tool read the same one. Only the package rename is here.
 */
export {
  type ImportRename,
  importRenames,
  type ManualChange,
  type MemberRename,
  manualChanges,
  memberRenames,
  type OptionRename,
  optionRenames,
  type PropRename,
  propRenames,
  type ValueRename,
  valueRenames,
};

/**
 * The package rename that ships with the single package: every internal `@weiui/<unit>` path
 * becomes its public module (a subpath of `packageName`, or the MCP/CLI package). Applied only
 * with `--package-names`.
 */
export function renamePackage(specifier: string): string | undefined {
  return publicModule(specifier);
}

/** The module path after the package (`react`, `react/headless`), under either package name. */
export function unitPath(specifier: string): string {
  if (specifier.startsWith("@weiui/")) return specifier.slice("@weiui/".length);
  if (specifier.startsWith(`${packageName}/`)) return specifier.slice(packageName.length + 1);
  return specifier;
}

/** The modules whose exports the tables name: WeiUI's, under either package name. */
export function isWeiUIModule(specifier: string): boolean {
  return (
    specifier.startsWith("@weiui/") ||
    specifier === packageName ||
    specifier.startsWith(`${packageName}/`)
  );
}
