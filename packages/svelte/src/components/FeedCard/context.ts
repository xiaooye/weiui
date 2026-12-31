// Generated from packages/core/src/blueprint/components/feed-card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 7bce58fb6ef046d3
import type { FeedCardController, ListItemAction } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What FeedCard shares with its parts. */
export const FeedCardContext =
  defineContext<CoreBinding<FeedCardController<ListItemAction<string>>>>("FeedCard");
