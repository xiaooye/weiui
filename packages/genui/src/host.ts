/*
 * `@weiui/genui/host`: the catalog of a view, a screen an application writes as a document. Its
 * author is the application itself, so it holds every component, each prop as the component declares
 * it, and the application's own components as `Block`s. Never check a generated document against it.
 *
 *   const catalog = createViewCatalog({ blocks: ["weather"] });
 */

import { type ActionDefinition, assembleCatalog, type Catalog } from "./catalog/catalog";
import { hostCatalogData } from "./catalog/catalog-host.generated";
import type { CatalogComponentData } from "./catalog/types";
import type { GenLimits } from "./format";
import { BLOCK } from "./validate";

export { AT_PROPS, MOTION_WORDS } from "./fields";
export { ROOM_SIZE_NAMES, type RoomSize, VIEW_EVENTS } from "./format";

export interface ViewCatalogOptions {
  /** The application's own components a `Block` may name; without it any name is taken. */
  readonly blocks?: readonly string[] | Readonly<Record<string, unknown>>;
  /** The actions a view may name, with their parameters; without it any name is taken. */
  readonly actions?: Readonly<Record<string, ActionDefinition>>;
}

/** An application's limits: its texts and lists are as long as they are. */
export const VIEW_LIMITS: GenLimits = {
  maxNodes: 5000,
  maxDepth: 100,
  maxChildren: 1000,
  maxStringLength: 1_000_000,
  maxTextLength: 1_000_000,
  maxDataChars: Number.POSITIVE_INFINITY,
  maxDocumentChars: Number.POSITIVE_INFINITY,
  maxItems: Number.POSITIVE_INFINITY,
  maxRenderedNodes: Number.POSITIVE_INFINITY,
  maxRepeatDepth: 16,
  maxExpressionSize: 256,
};

const block: CatalogComponentData = {
  name: BLOCK,
  component: BLOCK,
  status: "stable",
  kind: "content",
  description:
    "A component the application wrote by hand, by its registered `name`; `params` are its props, each a value or an expression.",
  props: {
    name: { type: { type: "string" }, required: true, source: "adapter" },
    params: { type: { type: "json" }, source: "adapter" },
  },
  children: "nodes",
  accepts: ["@flow"],
  slots: {},
  events: [],
};

/** Every component of a view, by its catalog data. */
export const viewCatalogData: readonly CatalogComponentData[] = [
  ...hostCatalogData.components,
  block,
];

export function createViewCatalog(options: ViewCatalogOptions = {}): Catalog {
  const { blocks } = options;
  return assembleCatalog(
    viewCatalogData,
    {
      limits: VIEW_LIMITS,
      layout: true,
      motion: true,
      ...(options.actions === undefined ? {} : { actions: options.actions }),
    },
    {
      trusted: true,
      blocks:
        blocks === undefined
          ? undefined
          : new Set(Array.isArray(blocks) ? (blocks as readonly string[]) : Object.keys(blocks)),
    },
  );
}
