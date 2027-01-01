import type { GenEvent, JsonValue } from "../format";
import type { FlowKind } from "../layout/rules";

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
   * A flat record: an object whose values are text, numbers, true or false, or null (a table's
   * row, a chart's datum), as a list's item. With `fields` it holds only those keys, each of its
   * type, and the `required` ones always.
   */
  | {
      readonly type: "record";
      readonly fields?: Readonly<Record<string, PropType>>;
      readonly required?: readonly string[];
    }
  /**
   * A date picker's value: one calendar date (`"2026-03-01"`), or a range of two
   * (`{ "start": "2026-03-01", "end": "2026-03-07" }`, start not after end), as its `mode` says.
   */
  | { readonly type: "dateOrRange" }
  /** One of several types, in a view's catalog only (a width in pixels or as a CSS length). */
  | { readonly type: "union"; readonly of: readonly PropType[] }
  /** Any JSON, in a view's catalog only (a Block's parameters). */
  | { readonly type: "json" };

export interface PropDef {
  readonly type: PropType;
  readonly description?: string;
  readonly required?: true;
  /**
   * `spec`: an option of the Core controller, its type from `@weiui/core/spec`. `runtime`: a prop
   * the specification does not hold (a visual variant, a label), its type read from the React
   * component's declared prop types at catalog-generation time. `adapter`: a prop no component
   * declares, which the adapter reads itself (Chart's `kind`, which picks the chart to draw).
   */
  readonly source: "spec" | "runtime" | "adapter";
}

/** What a component's place in a layout is, for the `accepts` rules (`@flow`, `@inline`…). */
export type ComponentKind = "layout" | "content" | "inline" | "control" | "action" | "part";

/** `node`: exactly one child node (an overlay's trigger, which holds the Button that opens it). */
export type ChildrenRule = "none" | "text" | "nodes" | "text-or-nodes" | "node";

/** One component or part, as the generated catalog data holds it. */
export interface CatalogComponentData {
  /** `Card`, or `Card.header` for a part. */
  readonly name: string;
  /** The registry's component: `Card` for `Card.header` too. */
  readonly component: string;
  readonly part?: string;
  /** `ecosystem`: an integration on a subpath of its own (`reactOnly`). */
  readonly status: "stable" | "preview" | "ecosystem";
  readonly kind: ComponentKind;
  readonly description: string;
  readonly props: Readonly<Record<string, PropDef>>;
  /** The prop that holds user-changed state (`value`, `checked`): bound, it writes back. */
  readonly state?: string;
  readonly children: ChildrenRule;
  /** Component names and `@kind` groups it accepts as children; its parts are added. */
  readonly accepts: readonly string[];
  /**
   * The component or part it must sit directly in: a part's, or a component's that works only
   * inside another (SidebarSubMenu in a Sidebar.group), which is then in no `@kind` group.
   */
  readonly parent?: string;
  /** Named slots → what may fill each. */
  readonly slots: Readonly<Record<string, readonly string[]>>;
  readonly events: readonly GenEvent[];
  /** For a part: the parts it must hold directly (a dialog's content, the title that names it). */
  readonly requires?: readonly string[];
  /**
   * Present on a component a host gets only by naming it (`createCatalog({ components })`), never
   * by default; `risk` is what the host takes on by doing so. Its parts follow it.
   */
  readonly optIn?: { readonly risk: string };
  /** Only the React renderer (`@weiui/genui/react`) draws it. */
  readonly reactOnly?: true;
  /**
   * A flow container: how it lays out its children (`stack`: along its `direction` prop, wrapping
   * when `wrap`; `grid`: in cells). What a child's layout is resolved against; absent, a block.
   */
  readonly flow?: FlowKind;
  /**
   * Props that show it working, valid against its props: what a tool adds a new one with where the
   * required props' bare values show nothing (a chart's few rows and its series).
   */
  readonly example?: Readonly<Record<string, JsonValue>>;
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
