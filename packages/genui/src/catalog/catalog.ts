/*
 * A host's catalog: the components a document may use (an allow-list over the derived data), the
 * actions it may name, the limits and the URL policy. Everything that validates, generates a
 * schema or renders reads this one object.
 */

import { DEFAULT_ALLOWED_PROTOCOLS, type LinkPolicy } from "@weiui/core/ai";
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
  /** The components a document may use, by name; their parts come with them. @default DEFAULT_COMPONENTS */
  readonly components?: readonly string[];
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
}

export interface Catalog {
  /** Allowed components and their parts, by name. */
  readonly components: ReadonlyMap<string, CatalogComponent>;
  readonly actions: ReadonlyMap<string, ActionDefinition>;
  readonly limits: GenLimits;
  readonly links: Required<LinkPolicy>;
  readonly allowImage: ((url: URL) => boolean) | undefined;
}

const data = catalogData.components;

/** Every stable component the package maps, in catalog order. */
export const DEFAULT_COMPONENTS: readonly string[] = data
  .filter((entry) => entry.status === "stable" && entry.part === undefined)
  .map((entry) => entry.name);

/** Every component the package maps, preview ones included. */
export const ALL_COMPONENTS: readonly string[] = data
  .filter((entry) => entry.part === undefined)
  .map((entry) => entry.name);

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
        if (entry.part !== undefined) continue;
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
  for (const name of names) {
    const entry = data.find((candidate) => candidate.name === name && candidate.part === undefined);
    if (entry === undefined) {
      throw new Error(`@weiui/genui: "${name}" is not a component the catalog maps`);
    }
    if (entry.status === "preview" && options.preview !== true) {
      throw new Error(`@weiui/genui: "${name}" is a preview component; pass preview: true`);
    }
  }
  const wanted = new Set(names);
  const allowed = data.filter((entry) => wanted.has(entry.component));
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
  };
}
