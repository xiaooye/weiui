import type { PortabilityClass, WeiFramework, WorkflowCatalog } from "@weiui/core/registry";

/**
 * The shape of the registry JSON: `<Name>.json` per component and `index.json`. Written by
 * `apps/docs/scripts/build-registry.ts` from the React sources and the docs pages, served at
 * `https://ui.wei-dev.com/registry/`. The component facts the specification holds (parts, roles,
 * attributes, states, stability, runtimes) are not in these files: readers take them from
 * Core, so they cannot go stale in a published file.
 */

/** One row in a component's props table. */
export interface RegistryPropSchema {
  /** Prop identifier (e.g. `variant`, `asChild`). */
  name: string;
  /** TypeScript type text with `import(...)` prefixes stripped. */
  type: string;
  /** Default value literal from the `@default` JSDoc tag, if any. */
  default?: string;
  /** True when the prop has no `?` optional marker. */
  required?: boolean;
  /** One-line JSDoc description, or empty when missing. */
  description: string;
}

/** One code sample from the component's docs page. */
export interface RegistryExampleSchema {
  /** "Basic" for the first, "Variant 2", "Variant 3", ... thereafter. */
  label: string;
  /** Raw TSX source of the fenced ```tsx block. */
  code: string;
}

/** What a reader adds from Core's registry when it loads a record. */
export interface RegistryRuntimeMetadata {
  portability: PortabilityClass;
  parts: readonly string[];
  frameworks: Readonly<Record<WeiFramework, boolean>>;
  status: "stable" | "preview" | "ecosystem";
}

/** Full per-component record emitted as `<Name>.json`. */
export interface RegistryComponentSchema {
  /** PascalCase component name. */
  name: string;
  /** Bucket used for filtering (form, overlay, data, etc.). */
  category: string;
  /** The docs page's first prose paragraph for the component; empty when it has none. */
  description: string;
  /** Subpath when the component is heavy, else the main barrel. */
  importPath: string;
  /** The subpath literal when heavy, else `null`. */
  subpathImport: string | null;
  /** Workspace dependencies the component pulls in. */
  dependencies: string[];
  /** The React props the component's types declare, less those the specification's options hold. */
  props: RegistryPropSchema[];
  /** Names of compound sub-components that live alongside. */
  compound: string[];
  /** Every component the React source file exports, `compound` and the others (`Step`). */
  exports?: string[];
  /**
   * For a part that renders parts of its own around the consumer's content: those parts,
   * outermost first, from Core's blueprint (`{ SpeedDial: ["SpeedDialMenu"] }`: an action written
   * in the dial sits in its menu). Absent when no part does.
   */
  childrenIn?: Record<string, string[]>;
  /** Up to four code samples from the docs page. */
  examples: RegistryExampleSchema[];
  /** Keyboard and accessibility bullets from the docs page. */
  accessibility: string[];
  /** The docs page and anchor that cover the component, e.g. `/docs/components/overlays#dialog`. */
  docs?: string;
  /** Added by readers from Core's registry; never in the file. */
  runtime?: RegistryRuntimeMetadata;
}

/** One row of `index.json`. */
export interface RegistryIndexEntry {
  name: string;
  category: string;
  description: string;
  /** The component's docs path and anchor. Older indexes omit this field. */
  docs?: string;
  /** Absolute URL to the per-component JSON on the docs site. */
  url: string;
  /** Every name a consumer may import for the component: itself and its compound parts. */
  exports?: string[];
  runtime?: RegistryRuntimeMetadata;
}

/** Summary record emitted as `index.json`. */
export interface RegistryIndex {
  workflows?: WorkflowCatalog;
  components: RegistryIndexEntry[];
  /** Content fingerprint of this registry build. */
  generatedAt: string;
  /** Schema/generator version for consumers to detect upgrades. */
  version: string;
}
