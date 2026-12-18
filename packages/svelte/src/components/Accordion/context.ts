// Generated from packages/core/src/blueprint/components/accordion.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 744c98e0b3dd624a
import type { AccordionController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Accordion shares with its parts. */
export const AccordionContext = defineContext<CoreBinding<AccordionController>>("Accordion");

/** What AccordionItem gives the parts inside it. */
export const AccordionItemContext = defineContext<{
  readonly value: string;
  readonly disabled: boolean;
}>("AccordionItem");
