import type { GenEvent } from "../format";

/** The type of a prop: what JSON may stand for it. A subset of JSON Schema, kept that way. */
export type PropType =
  | {
      readonly type: "string";
      readonly enum?: readonly string[];
      readonly pattern?: string;
      readonly maxLength?: number;
      /**
       * `url`: a link, which must pass Core's link check (`https:`, `http:`, `mailto:` by default).
       * `image`: an image source, which must be `https:` and allowed by the host's `allowImage`.
       * `date`: a calendar date, ISO 8601 `YYYY-MM-DD`, that exists.
       */
      readonly format?: "url" | "image" | "date";
    }
  | {
      readonly type: "number" | "integer";
      readonly minimum?: number;
      readonly maximum?: number;
      readonly enum?: readonly number[];
    }
  | { readonly type: "boolean" }
  | { readonly type: "array"; readonly items: PropType; readonly maxItems?: number }
  /**
   * A date picker's value: one calendar date (`"2026-03-01"`), or a range of two
   * (`{ "start": "2026-03-01", "end": "2026-03-07" }`, start not after end), as its `mode` says.
   */
  | { readonly type: "dateOrRange" };

export interface PropDef {
  readonly type: PropType;
  readonly description?: string;
  readonly required?: true;
  /**
   * `spec`: an option of the Core controller, its type from `@weiui/core/spec`. `runtime`: a prop
   * the specification does not hold (a visual variant, a label), its type read from the React
   * component's declared prop types at catalog-generation time.
   */
  readonly source: "spec" | "runtime";
}

/** What a component's place in a layout is, for the `accepts` rules (`@flow`, `@inline`…). */
export type ComponentKind = "layout" | "content" | "inline" | "control" | "action" | "part";

export type ChildrenRule = "none" | "text" | "nodes" | "text-or-nodes";

/** One component or part, as the generated catalog data holds it. */
export interface CatalogComponentData {
  /** `Card`, or `Card.header` for a part. */
  readonly name: string;
  /** The registry's component: `Card` for `Card.header` too. */
  readonly component: string;
  readonly part?: string;
  readonly status: "stable" | "preview";
  readonly kind: ComponentKind;
  readonly description: string;
  readonly props: Readonly<Record<string, PropDef>>;
  /** The prop that holds user-changed state (`value`, `checked`): bound, it writes back. */
  readonly state?: string;
  readonly children: ChildrenRule;
  /** Component names and `@kind` groups it accepts as children; its parts are added. */
  readonly accepts: readonly string[];
  /** For a part: the component or part it must sit directly in. */
  readonly parent?: string;
  /** Named slots → what may fill each. */
  readonly slots: Readonly<Record<string, readonly string[]>>;
  readonly events: readonly GenEvent[];
}

export interface CatalogData {
  readonly version: 1;
  readonly components: readonly CatalogComponentData[];
}

/** A catalog entry once a host chose its components: `accepts` lists only allowed names. */
export interface CatalogComponent extends Omit<CatalogComponentData, "accepts" | "slots"> {
  readonly accepts: ReadonlySet<string>;
  readonly slots: Readonly<Record<string, ReadonlySet<string>>>;
}
