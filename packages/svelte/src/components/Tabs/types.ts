// Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 861cdbcd1e1fd452
import type { TabsActivationMode, TabsOrientation } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface TabsProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "value"
    | "defaultValue"
    | "orientation"
    | "loop"
    | "activationMode"
    | "detached"
    | "variant"
    | "onValueChange"
    | "child"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  orientation?: TabsOrientation;
  /** Whether the arrow keys wrap from the last tab to the first and back. */
  loop?: boolean;
  activationMode?: TabsActivationMode;
  /** What the tabs show is elsewhere on the page: they name no panel of their own. */
  detached?: boolean;
  /**
   * @remarks `segmented`: tabs in a tray, the selected one raised. `plain`: words alone, the
   * selected one darker and bolder, with its panel right under them, unpadded and as tall as the
   * space left.
   */
  variant?: "segmented" | "plain";
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** The content. */
  children?: Snippet<[{ value: string }]>;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** The list of tabs: name it with `aria-label` or `aria-labelledby`, on it or on the tabs. */
export interface TabsListProps
  extends Omit<SvelteHTMLElements["div"], "children" | "overflow" | "child"> {
  /**
   * @remarks Tabs that do not fit wrap onto another row, or `scroll` sideways in one: that row
   * fades where there is more, and the selected tab comes into view by itself.
   */
  overflow?: "wrap" | "scroll";
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface TabsTriggerProps
  extends Omit<
    SvelteHTMLElements["button"],
    "children" | "padding" | "value" | "disabled" | "child"
  > {
  /** `none`: it has no padding of its own, for content that brings its own. */
  padding?: "none";
  /** The value of the tab, unique in its tabs. */
  value: string;
  /** @remarks Prevents the tab from receiving focus or being activated. */
  disabled?: boolean;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface TabsContentProps
  extends Omit<SvelteHTMLElements["div"], "children" | "padding" | "value" | "child"> {
  /** `none`: it has no padding of its own, for content that brings its own. */
  padding?: "none";
  /** The value of the tab whose panel it is. */
  value: string;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
