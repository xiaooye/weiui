/**
 * Where WeiUI is published, for everything a consumer reads: install commands, import lines in
 * generated code and docs, the MCP server's and the CLI's answers. Code in this repository imports
 * the internal build units `@weiui/<unit>`; only the assembled package is published, so a name a
 * reader sees goes through `publicModule` / `publicText` instead of being spelled out.
 *
 * `packageName` is a copy of `packages/ui/package.json`'s `"name"`, the one place the name is set:
 * `pnpm package:sync` writes it here, `pnpm check:package` fails while the two differ.
 */
export const packageName = "@wx-dev/ui";

/** The command-line tool's package; its command is `cliCommand`. */
export const cliPackageName = `${packageName}-cli`;
/** The MCP server's package; its command is `mcpCommand`. */
export const mcpPackageName = `${packageName}-mcp`;
export const cliCommand = "weiui";
export const mcpCommand = "weiui-mcp";
export const docsUrl = "https://ui.wei-dev.com";

/** The internal units the published package carries, each as the subpath of the same name. */
export const bundledUnits = [
  "a11y",
  "core",
  "css",
  "elements",
  "genui",
  "icons",
  "react",
  "svelte",
  "tokens",
  "vue",
] as const;
export type BundledUnit = (typeof bundledUnits)[number];

const companions: Readonly<Record<string, string>> = { cli: cliPackageName, mcp: mcpPackageName };
const INTERNAL = /^@weiui\/([a-z0-9-]+)((?:\/[\w.*-]+)*)$/;

/**
 * The public module for an internal one: `@weiui/react/editor` → `@wx-dev/ui/react/editor`,
 * `@weiui/mcp` → `@wx-dev/ui-mcp`. `undefined` for a specifier that is not a published unit's.
 */
export function publicModule(specifier: string): string | undefined {
  const match = INTERNAL.exec(specifier);
  if (match === null) return undefined;
  const unit = match[1] as string;
  const rest = match[2] ?? "";
  if ((bundledUnits as readonly string[]).includes(unit)) return `${packageName}/${unit}${rest}`;
  const companion = companions[unit];
  return companion === undefined ? undefined : `${companion}${rest}`;
}

/** What a consumer installs to get an internal module: the package, never a subpath. */
export function publicPackage(specifier: string): string | undefined {
  const match = INTERNAL.exec(specifier);
  if (match === null) return undefined;
  const unit = match[1] as string;
  if ((bundledUnits as readonly string[]).includes(unit)) return packageName;
  return companions[unit];
}

const INSTALL =
  /(?:^|[\s`>"'(])(?:npm\s+(?:i|install|add)|pnpm\s+(?:add|i|install)|yarn\s+add|bun\s+add)\s/;
// Keep the HTML comment opener out of the regex literal. Next escapes it when minifying.
const MENTION = /(?<!-{2}filter[ =])@weiui\/[a-z0-9-]+(?:\/[\w.*-]+)*/g;
/** `npx weiui …` would fetch whatever is published as `weiui`; the CLI's package is `cliPackageName`. */
const NPX_CLI = new RegExp(`\\bnpx(\\s+-y)?\\s+${cliCommand}(?=[\\s\`'"]|$)`, "g");

function literal(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

/**
 * Prose or code with every published `@weiui/…` name turned public. On a line that installs
 * (`pnpm add @weiui/react @weiui/css`) the units become the one package (`pnpm add @wx-dev/ui`);
 * elsewhere a module keeps its subpath. A unit named in a workspace filter (`pnpm --filter <unit>`)
 * and the names of units that are not published stay as they are. `npx weiui <command>` becomes
 * `npx <cliPackageName> <command>`, which runs the installed CLI or fetches the right package.
 */
export function publicText(source: string): string {
  const text = source.includes("npx")
    ? source.replace(NPX_CLI, (_, yes = "") => `npx${yes} ${cliPackageName}`)
    : source;
  if (!text.includes("@weiui/")) return text;
  const repeated = new RegExp(
    `(${literal(packageName)})(?:\\s+${literal(packageName)}(?=[\\s\`<"']|$))+`,
    "g",
  );
  return text
    .split("\n")
    .map((line) => {
      if (!line.includes("@weiui/")) return line;
      const install = INSTALL.test(line);
      const out = line.replace(MENTION, (mention) =>
        install ? (publicPackage(mention) ?? mention) : (publicModule(mention) ?? mention),
      );
      return install ? out.replace(repeated, "$1") : out;
    })
    .join("\n");
}
