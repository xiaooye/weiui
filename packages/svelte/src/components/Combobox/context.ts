import type { ComboboxController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding.svelte.ts";
import type { ListboxOptions } from "../../listbox.svelte.ts";

export interface ComboboxContext extends CoreBinding<ComboboxController> {
  /** The options rendered in the list, for Core's collection. */
  readonly options: ListboxOptions;
  /** The field: its own events drive the list, so a press on it is not one outside. */
  input: HTMLElement | undefined;
}

export const comboboxContext = defineContext<ComboboxContext>("Combobox");
