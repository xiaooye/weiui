// Generated from packages/core/src/blueprint/components/list-item.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 42ab9f71dc382a9e
import type { ListItemAction, ListItemController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What ListItem shares with its parts. */
export const ListItemContext =
  defineContext<CoreBinding<ListItemController<ListItemAction<string>>>>("ListItem");
