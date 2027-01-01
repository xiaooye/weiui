// Generated from packages/core/src/blueprint/components/poster-card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 6a6f156c681a0a81
import type { FeedCardController, ListItemAction } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What PosterCard shares with its parts. */
export const PosterCardContext =
  defineContext<CoreBinding<FeedCardController<ListItemAction<string>>>>("PosterCard");
