/**
 * The shape of the API reference data `scripts/build-api-reference.ts` writes and
 * `<ApiReference>` / `<RuntimeTabs>` read. Everything in it is read from code: Core's component
 * specification, the React types, the behavior scenarios and the runtimes' fixtures.
 */

export type ApiRuntime = "react" | "vue" | "svelte" | "elements";

type RuntimeStatus = "stable" | "preview" | "ecosystem";
export type RuntimeEntry =
  | { support: "missing"; status: RuntimeStatus }
  | {
      support: "available" | "restricted";
      status: RuntimeStatus;
      value: string;
      importPath: string;
      directPath?: string;
    };
export type RuntimeMatrix = Record<string, Partial<Record<ApiRuntime, RuntimeEntry>>>;

/** One prop, option or callback. */
export interface ApiProp {
  name: string;
  type: string;
  optional: boolean;
  default?: string;
  description: string;
  /** Where it was read from: Core's specification, or the React types (a prop Core does not carry). */
  source: "specification" | "react";
  /** The description was made from the name and type, because the code carries none. */
  fallback?: true;
}

export interface ApiAttribute {
  name: string;
  /** The values it takes, when it takes one of a few words. */
  values?: string[];
}

/** One part of a component. */
export interface ApiPart {
  name: string;
  /** The JSX name the React runtime exports it as. */
  jsx: string;
  /** How deep in the part tree it sits (the root is 0). */
  depth: number;
  roles: string[];
  attributes: ApiAttribute[];
  listeners: string[];
  /** The props its React component declares itself, when it declares any. */
  props: ApiProp[];
}

export interface ApiKeyboard {
  part: string;
  keys: string[];
  effect: string;
}

export interface ApiScenario {
  id: string;
  title: string;
}

/** An export that stands beside the component (`BarChart` of `Chart`) with props of its own. */
export interface ApiMember {
  name: string;
  props: ApiProp[];
}

export interface ApiComponent {
  name: string;
  /** Whether Core's registry lists it (an export of the React package that is not one has no runtimes). */
  registered: boolean;
  status?: "stable" | "preview" | "ecosystem";
  portability?: string;
  runtimes: ApiRuntime[];
  /** Where it is imported from. */
  importPath: string;
  /** Whether Core's specification, not a hand-written list, gave the parts. */
  specified: boolean;
  props: ApiProp[];
  parts: ApiPart[];
  keyboard: ApiKeyboard[];
  scenarios: ApiScenario[];
  members: ApiMember[];
}

/** The primary example of a component in one runtime, and where it was read from. */
export interface ApiExample {
  /** Vue script setup, kept separate from the HTML template. */
  preamble?: string;
  code: string;
  language: string;
  /** A short, readable origin: "the Vue runtime's behavior fixture `dialog`". */
  origin: string;
}

export interface BoundField {
  name: string;
  source: string;
  type: string;
  required: boolean;
  default?: string;
  binding?: string;
  property?: string;
  kind?: "attribute" | "property";
}
export interface BoundPart {
  name: string;
  source: string;
  fields: BoundField[];
  events: string[];
  slots: { name: string; scope: string[] }[];
}
export type RuntimeBindings = Record<string, Partial<Record<ApiRuntime, BoundPart[]>>>;
export interface ApiReferenceData {
  bindings: RuntimeBindings;
  matrix: RuntimeMatrix;
  components: Record<string, ApiComponent>;
  /** By component name, then runtime. */
  examples: Record<string, Partial<Record<ApiRuntime, ApiExample>>>;
  /** How many descriptions were made from a name and a type because the code has none. */
  fallbackDescriptions: number;
  /** The names of the props that have one, by component: for the owner's JSDoc to-do, reported by the build. */
  fallbackNames: Record<string, string[]>;
}
