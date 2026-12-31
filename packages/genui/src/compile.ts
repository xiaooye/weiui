/*
 * `@weiui/genui/compile`: a view, an application's own screen as a document, printed as the
 * component a person would write. Pure: no DOM, no files; the same document gives the same bytes.
 *
 *   const { code, issues } = compileView(document, {
 *     name: "OverviewTiles",
 *     model: { from: "./overview-model" },
 *     blocks: { weather: { from: "./weather", export: "WeatherTile" } },
 *   });
 */

import type { Catalog } from "./catalog/catalog";
import { build, type Issue } from "./compile/build";
import { print } from "./compile/doc";
import { elementsModule } from "./compile/elements";
import { isComponentName, reactModule } from "./compile/react";
import { svelteModule } from "./compile/svelte";
import type { Runtime } from "./compile/table";
import { vueModule } from "./compile/vue";
import type { GenDocumentInput } from "./format";
import { createViewCatalog } from "./host";
import { validateDocument } from "./validate";

export type { Issue } from "./compile/build";
export type { Runtime } from "./compile/table";

export interface CompileOptions {
  /** The component's name: `OverviewTiles`. */
  readonly name: string;
  /** What the document is checked against. @default a view's, with these `blocks` */
  readonly catalog?: Catalog;
  /** Where the host's types are: `Data` and `Actions` are imported from there, by these names. */
  readonly model?: { readonly from: string; readonly data?: string; readonly actions?: string };
  /** Block name → the module and export that draw it. */
  readonly blocks?: Readonly<Record<string, { readonly from: string; readonly export?: string }>>;
  /** Package name to import from. @default "@wx-dev/ui" */
  readonly package?: string;
  /** What it is written for. @default "react" */
  readonly target?: Runtime;
  /** What the first line says it was made from. @default "a view" */
  readonly source?: string;
}

export interface CompiledView {
  /** The file; `""` when the document has no root to draw. */
  readonly code: string;
  readonly issues: readonly Issue[];
  /** The components it imports, by name. */
  readonly components: readonly string[];
}

const PRINTERS = {
  react: reactModule,
  vue: vueModule,
  svelte: svelteModule,
  elements: elementsModule,
} as const;
/** The file a view for each runtime is written in. */
export const EXTENSIONS: Readonly<Record<Runtime, string>> = {
  react: ".tsx",
  vue: ".vue",
  svelte: ".svelte",
  elements: ".ts",
};

/**
 * `document` as a component of `target`: React in TypeScript, a Vue or Svelte file, or a function
 * for WeiUI Elements that `mount` of `@weiui/genui/dom` draws. Never throws: what is wrong is in
 * `issues`.
 */
export function compileView(document: GenDocumentInput, options: CompileOptions): CompiledView {
  const blocks = options.blocks ?? {};
  const catalog = options.catalog ?? createViewCatalog({ blocks: Object.keys(blocks) });
  const checked = validateDocument(document, catalog);
  const issues: Issue[] = [...checked.errors];
  const fail = (code: string, message: string, hint: string) =>
    issues.push({ code, path: "", message, hint, severity: "error" });
  if (!isComponentName(options.name)) {
    fail(
      "invalid-name",
      `"${options.name}" is not a component's name.`,
      "Write it as OverviewTiles.",
    );
  }
  const { tree } = checked;
  if (tree?.root === undefined || !tree.nodes.has(tree.root)) {
    return { code: "", issues, components: [] };
  }
  const target = options.target ?? "react";
  const built = build(tree, catalog, issues, target);
  const components = [...built.imports.values()].flatMap((used) => [...used]);
  for (const [component, block] of built.blocks) {
    if (blocks[block] === undefined && !issues.some((found) => found.code === "unknown-block"))
      fail(
        "unknown-block",
        `Nothing says where the block "${block}" is.`,
        `Give options.blocks["${block}"].`,
      );
    if (components.includes(component))
      fail(
        "name-taken",
        `The block "${block}" has the name of a component.`,
        "Give it another name.",
      );
  }
  if (components.includes(options.name))
    fail("name-taken", `The view has the name of a component it uses.`, "Give it another name.");
  return {
    code: print(
      PRINTERS[target](built, {
        name: options.name,
        package: options.package ?? "@wx-dev/ui",
        source: options.source ?? "a view",
        locale: tree.locale,
        blocks,
        refuse: (message, hint) => fail("no-form", message, hint),
        ...(options.model === undefined ? {} : { model: options.model }),
      }),
    ),
    issues,
    components: components.sort(),
  };
}
