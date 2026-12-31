/*
 * A host's catalog: the components a document may use (an allow-list over the derived data), the
 * actions it may name, the limits and the URL policy. Everything that validates, generates a
 * schema or renders reads this one object.
 */

import { DEFAULT_ALLOWED_PROTOCOLS, type LinkPolicy } from "@weiui/core/ai/links";
import { DEFAULT_LIMITS, type GenLimits } from "../format";
import { assertParamsSchema, type ParamsSchema } from "../params";
import { catalogData } from "./catalog.generated";
import type { CatalogComponent, CatalogComponentData, ComponentKind } from "./types";

/** One action a document may name: the only way a generated interface affects anything. */
export interface ActionDefinition {
  /** What it does, for the model and for the confirmation. */
  readonly description?: string;
  /** Its parameters; absent means it takes none. */
  readonly params?: ParamsSchema;
  /** Runs only after the user approves it in a confirmation. */
  readonly destructive?: boolean;
  /**
   * The confirmation's text: the host's words, never the model's. Defaults to the description
   * (or the name) as the title; the Confirmation adds its own "This can't be undone".
   */
  readonly confirm?: {
    readonly title: string;
    readonly description?: string;
    readonly approveLabel?: string;
    readonly denyLabel?: string;
  };
}

export interface CatalogOptions {
  /**
   * The components a document may use, by name; their parts come with them. An opt-in component
   * is allowed only here, by name, and only when `extend` brings its data.
   * @default DEFAULT_COMPONENTS
   */
  readonly components?: readonly string[];
  /**
   * More mapped components the host brings: pass `extendedCatalog` from `@weiui/genui/extended`.
   * Bringing the data opens nothing: a component from `extend` is in the catalog only when
   * `components` names it. A name that is also a built-in one is refused. For every component the
   * package maps:
   *
   *   createCatalog({
   *     extend: extendedCatalog,
   *     components: [...ALL_COMPONENTS, ...Object.keys(OPT_IN_COMPONENTS)],
   *     preview: true,
   *   })
   */
  readonly extend?: readonly CatalogComponentData[];
  /** Allows preview components in `components`. @default false */
  readonly preview?: boolean;
  readonly actions?: Readonly<Record<string, ActionDefinition>>;
  readonly limits?: Partial<GenLimits>;
  /** Protocols a link may use. @default ["https:", "http:", "mailto:"] */
  readonly links?: LinkPolicy;
  /**
   * Whether an image may load from `url` (already `https:` and parsed). Without it no image
   * loads: a rendered image URL is how injected instructions leak data.
   */
  readonly allowImage?: (url: URL) => boolean;
  /**
   * Lets a node carry a `layout`: its size, alignment, grid span, absolute placement and, on a
   * Stack or Grid, its padding and how it places its children. Tokens and percentages only. Off,
   * a node with `layout` is refused, and the schema and the prompt do not mention it.
   * @default false
   */
  readonly layout?: boolean;
  /**
   * Lets a node say how it comes, goes and moves (`motion`), in Core's motion words. The reader's
   * preference for less motion always wins.
   * @default false
   */
  readonly motion?: boolean;
}

export interface Catalog {
  /** Allowed components and their parts, by name. */
  readonly components: ReadonlyMap<string, CatalogComponent>;
  readonly actions: ReadonlyMap<string, ActionDefinition>;
  readonly limits: GenLimits;
  readonly links: Required<LinkPolicy>;
  readonly allowImage: ((url: URL) => boolean) | undefined;
  /** Whether a node may carry a `layout`. */
  readonly layout: boolean;
  /** Whether a node may carry a `motion`. */
  readonly motion: boolean;
  /**
   * The documents are the application's own (`createViewCatalog`), not generated: links may be
   * relative, images come from anywhere, and without `actions` any action may be named.
   */
  readonly trusted: boolean;
  /** The components of the application a `Block` may name; `undefined` when any. */
  readonly blocks: ReadonlySet<string> | undefined;
}

const data = catalogData.components;
const roots = data.filter((entry) => entry.part === undefined);

/** Every stable component the package maps. */
export const DEFAULT_COMPONENTS: readonly string[] = roots
  .filter((entry) => entry.status === "stable")
  .map((entry) => entry.name);

/** Every built-in component, preview ones included. */
export const ALL_COMPONENTS: readonly string[] = roots.map((entry) => entry.name);

const ACTION_NAME = /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;
const FLOW: ReadonlySet<ComponentKind> = new Set([
  "layout",
  "content",
  "inline",
  "control",
  "action",
]);

function resolve(tokens: readonly string[], allowed: readonly CatalogComponentData[]): Set<string> {
  const out = new Set<string>();
  for (const token of tokens) {
    if (token.startsWith("@")) {
      const kind = token.slice(1);
      for (const entry of allowed) {
        // A part, or a component that sits only in one place, is in no group.
        if (entry.part !== undefined || entry.parent !== undefined) continue;
        if (kind === "flow" ? FLOW.has(entry.kind) : entry.kind === kind) out.add(entry.name);
      }
    } else if (allowed.some((entry) => entry.name === token)) {
      out.add(token);
    }
  }
  return out;
}

export function createCatalog(options: CatalogOptions = {}): Catalog {
  const names = options.components ?? DEFAULT_COMPONENTS;
  const builtIn = new Set(data.map((entry) => entry.name));
  const extended = new Set<string>();
  for (const entry of options.extend ?? []) {
    if (builtIn.has(entry.name) || extended.has(entry.name)) {
      throw new Error(
        `@weiui/genui: extend: "${entry.name}" is already a component of the catalog`,
      );
    }
    extended.add(entry.name);
  }
  const pool = [...data, ...(options.extend ?? [])];
  for (const name of names) {
    const entry = pool.find((candidate) => candidate.name === name && candidate.part === undefined);
    if (entry === undefined) {
      const hint =
        options.extend === undefined
          ? " (an opt-in component needs its data: pass extend: extendedCatalog from @weiui/genui/extended)"
          : "";
      throw new Error(`@weiui/genui: "${name}" is not a component the catalog maps${hint}`);
    }
    if (entry.status === "preview" && options.preview !== true) {
      throw new Error(`@weiui/genui: "${name}" is a preview component; pass preview: true`);
    }
  }
  const wanted = new Set(names);
  return assembleCatalog(
    pool.filter((entry) => wanted.has(entry.component)),
    options,
  );
}

/** A catalog of these entries: `createCatalog` once it chose them, and a view's catalog. */
export function assembleCatalog(
  allowed: readonly CatalogComponentData[],
  options: CatalogOptions,
  own: { readonly trusted?: boolean; readonly blocks?: ReadonlySet<string> | undefined } = {},
): Catalog {
  const components = new Map<string, CatalogComponent>();
  for (const entry of allowed) {
    components.set(entry.name, {
      ...entry,
      accepts: resolve(entry.accepts, allowed),
      slots: Object.fromEntries(
        Object.entries(entry.slots).map(([slot, tokens]) => [slot, resolve(tokens, allowed)]),
      ),
    });
  }

  const actions = new Map<string, ActionDefinition>();
  for (const [name, action] of Object.entries(options.actions ?? {})) {
    if (!ACTION_NAME.test(name)) throw new Error(`@weiui/genui: "${name}" is not an action name`);
    if (action.params !== undefined) assertParamsSchema(action.params, `actions.${name}.params`);
    actions.set(name, action);
  }

  return {
    components,
    actions,
    limits: { ...DEFAULT_LIMITS, ...options.limits },
    links: { allowedProtocols: options.links?.allowedProtocols ?? DEFAULT_ALLOWED_PROTOCOLS },
    allowImage: options.allowImage,
    layout: options.layout === true,
    motion: options.motion === true,
    trusted: own.trusted === true,
    blocks: own.blocks,
  };
}
