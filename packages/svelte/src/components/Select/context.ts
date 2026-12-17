import type { SelectController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding.svelte.ts";
import type { ListboxOptions } from "../../listbox.svelte.ts";

export interface SelectContext extends CoreBinding<SelectController> {
  /** The options rendered in the list, for Core's collection. */
  readonly options: ListboxOptions;
  /** The trigger: a press on it is not one outside the list, and focus returns to it. */
  trigger: HTMLElement | undefined;
}

export const selectContext = defineContext<SelectContext>("Select");
