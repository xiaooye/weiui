// Generated from packages/core/src/blueprint/components/ai/message.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 06f447bf70bbb6c5
import type { MessageController, MessageRole } from "@weiui/core/ai";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Message shares with its parts. */
export const MessageContext = defineContext<
  CoreBinding<MessageController> & { readonly role: MessageRole }
>("Message");
