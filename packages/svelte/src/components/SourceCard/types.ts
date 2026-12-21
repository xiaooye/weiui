// Generated from packages/core/src/blueprint/components/ai/source-card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a3f1144271fa5988
import type { SourcePart } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface SourceCardProps
  extends Omit<
    SvelteHTMLElements["a"],
    "children" | "id" | "source" | "linkTarget" | "allowedProtocols" | "onOpen" | "icon"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  source: SourcePart;
  linkTarget?: "_blank" | "_self";
  allowedProtocols?: readonly string[];
  onOpen?: () => void;
  /** The content of its icon slot. */
  icon?: Snippet;
}
