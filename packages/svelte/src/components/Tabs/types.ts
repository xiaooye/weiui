import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

export interface TabsProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  /** The tab selected at first, when the tabs hold their own state. */
  defaultValue?: string;
  /** The selected tab, when the owner holds it: `bind:value`. */
  value?: string;
  /** Called with the tab an interaction asks for. */
  onValueChange?: (value: string) => void;
}

export type TabsActivationMode = "automatic" | "manual";

export interface TabsListProps extends HTMLAttributes<HTMLDivElement> {
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** Whether the arrow keys wrap from the last tab to the first and back. @default true */
  loop?: boolean;
  /** Whether a tab the arrows reach is selected at once, or only on Enter or Space. @default "automatic" */
  activationMode?: TabsActivationMode;
}

export interface TabsTriggerProps extends HTMLButtonAttributes {
  /** The tab's value: what the tabs' value is while it is selected. */
  value: string;
}

export interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  /** The value of the tab this panel belongs to. */
  value: string;
}
