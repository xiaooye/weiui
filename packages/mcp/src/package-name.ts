/**
 * The names the server writes for a reader (import lines in generated docs, answers, migration
 * notes). They come from `@weiui/core/distribution`, the one place the published name is set
 * (synced from `packages/ui/package.json`), so this package never spells it.
 */
import { packageName } from "@weiui/core/distribution";

export {
  cliPackageName,
  mcpCommand,
  mcpPackageName,
  packageName,
  publicModule,
  publicText,
} from "@weiui/core/distribution";

/** The module a consumer imports a runtime (or a subpath of it) from: `<package>/react/ai`. */
export function runtimeModule(runtime: string, subpath?: string): string {
  return `${packageName}/${runtime}${subpath ? `/${subpath}` : ""}`;
}
