import type { PopoverController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding.svelte.ts";

export const popoverContext = defineContext<CoreBinding<PopoverController>>("Popover");
