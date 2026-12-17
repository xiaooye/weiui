import type { DialogController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding.svelte.ts";

export const dialogContext = defineContext<CoreBinding<DialogController>>("Dialog");
