/**
 * The names the CLI prints and writes for a reader (`weiui init`, `agent-kit`, `add`, install
 * hints). They come from `@weiui/core/distribution`, the one place the published name is set
 * (synced from `packages/ui/package.json`), so this package never spells it.
 */
export {
  cliCommand,
  cliPackageName,
  mcpCommand,
  mcpPackageName,
  packageName,
  publicModule,
  publicText,
} from "@weiui/core/distribution";
