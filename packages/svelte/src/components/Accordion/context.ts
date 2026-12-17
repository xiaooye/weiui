import type { AccordionController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding.svelte.ts";

export const accordionContext = defineContext<CoreBinding<AccordionController>>("Accordion");

/** The item a part sits in; getters, so that a part follows the item's props. */
export interface AccordionItemContext {
  readonly value: string;
  readonly disabled: boolean;
}

export const accordionItemContext = defineContext<AccordionItemContext>("AccordionItem");
