import {
  type AnnounceMode,
  createMessageController,
  type MessageController,
  type MessageListController,
  type MessageRole,
  type MessageStatus,
} from "@weiui/core/ai";
import { useLayoutEffect } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiConfig, useReducedMotion } from "../../shared/ai-provider";

export interface UseMessageOptions {
  /** The root's ID; the author's ID is derived from it. Generated when absent. */
  id?: string;
  role: MessageRole;
  /** @default "complete" */
  status?: MessageStatus;
  /** The author's name; "You" / "Assistant"… by role when absent. */
  authorName?: string;
  /** Why the response failed: said with the error. */
  error?: { message: string };
  /** How status changes are spoken; the provider's when absent. */
  announce?: AnnounceMode;
  /**
   * The list it is in: its root then carries the list's props for its place (`index`), and
   * `placed()` asks the list whether it arrived live.
   */
  list?: MessageListController;
  /** Its place among the list's loaded messages, from 0. */
  index?: number;
}

/**
 * Core's message, bound to the calling component and to the nearest `AiProvider`. Its status is
 * synced after each render: the first is a baseline, so a message rendered from history is silent.
 */
export function useMessage(options: UseMessageOptions): MessageController {
  const generatedId = useId("message");
  const latest = useLatest(options);
  const config = useAiConfig();
  const latestConfig = useLatest(config);
  const reduced = useLatest(useReducedMotion());
  const [controller] = useCoreController(() =>
    createMessageController({
      id: options.id ?? generatedId,
      role: () => latest.current.role,
      status: options.status ?? "complete",
      authorName: () => latest.current.authorName,
      error: () => latest.current.error,
      announce: () => latest.current.announce ?? latestConfig.current.announce,
      strings: () => latestConfig.current.strings,
      locale: () => latestConfig.current.locale,
      announcer: config.announcer,
      reducedMotion: () => reduced.current,
      list: () => latest.current.list,
      index: () => latest.current.index,
    }),
  );
  const status = options.status ?? "complete";
  useLayoutEffect(() => {
    controller.syncStatus(status);
  }, [controller, status]);
  return controller;
}
