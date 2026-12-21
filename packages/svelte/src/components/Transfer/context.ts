// Generated from packages/core/src/blueprint/components/transfer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated d6d77e5d1c0e03e7
import type { CollectionItem, TransferController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Transfer shares with its parts. */
export const TransferContext =
  defineContext<CoreBinding<TransferController<CollectionItem>>>("Transfer");
