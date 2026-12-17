import {
  type AnnounceMode,
  createMessageListController,
  type MessageListController,
} from "@weiui/core/ai";
import { useLayoutEffect, useRef } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiConfig, useReducedMotion } from "../../shared/ai-provider";

export interface UseMessageListOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The log's name. @default "Conversation"; ignored when `labelledBy` is given */
  label?: string;
  /** The ID of a visible heading that names the log. */
  labelledBy?: string;
  /** How many messages are loaded. */
  count: number;
  /** How many messages the conversation has, when known. */
  total?: number;
  /** Whether earlier messages can still be loaded. @default false */
  moreHistory?: boolean;
  /** Whether earlier messages are loading. @default false */
  loadingHistory?: boolean;
  /** How near the start (px) asks for history. @default 400 */
  historyThreshold?: number;
  /** How near the end (px) counts as at the end. @default 48 */
  stickThreshold?: number;
  /** How the conversation is spoken; the provider's when absent. */
  announce?: AnnounceMode;
  /** Asked once per approach to the start, while there is more history and none is loading. */
  onLoadHistory?: () => void;
  onStuckChange?: (stuck: boolean) => void;
  /** A virtualized list renders this message before focus moves to it. */
  onRequestVisible?: (index: number) => void;
  /** Ctrl+End / Ctrl+Home: by default focus moves to the first focusable after / before the list. */
  onLeave?: (direction: "before" | "after") => void;
}

/**
 * Core's message list, bound to the calling component and to the nearest `AiProvider`. It syncs
 * after every render, once the messages' own effects have run: a message knows whether it
 * arrived live by comparing its place with the count the list last saw.
 */
export function useMessageList(
  options: UseMessageListOptions,
  leave: (direction: "before" | "after") => void,
): MessageListController {
  const generatedId = useId("message-list");
  const latest = useLatest(options);
  const latestLeave = useLatest(leave);
  const config = useAiConfig();
  const latestConfig = useLatest(config);
  const reduced = useLatest(useReducedMotion());
  const [controller] = useCoreController(() =>
    createMessageListController({
      id: options.id ?? generatedId,
      label: () => latest.current.label,
      labelledBy: () => latest.current.labelledBy,
      count: () => latest.current.count,
      total: () => latest.current.total,
      moreHistory: () => latest.current.moreHistory ?? false,
      loadingHistory: () => latest.current.loadingHistory ?? false,
      historyThreshold: options.historyThreshold,
      stickThreshold: options.stickThreshold,
      announce: () => latest.current.announce ?? latestConfig.current.announce,
      onLoadHistory: () => latest.current.onLoadHistory?.(),
      onStuckChange: (stuck) => latest.current.onStuckChange?.(stuck),
      onRequestVisible: (index) => latest.current.onRequestVisible?.(index),
      onLeave: (direction) => (latest.current.onLeave ?? latestLeave.current)(direction),
      strings: () => latestConfig.current.strings,
      locale: () => latestConfig.current.locale,
      announcer: config.announcer,
      reducedMotion: () => reduced.current,
    }),
  );
  // After every render, once the messages' own effects have run; a sync only when what it
  // compares changed, since a sync with nothing new would forget a pending `prepending()`.
  const synced = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    const now = `${latest.current.count}\u0000${latest.current.loadingHistory ?? false}`;
    if (synced.current === now) return;
    synced.current = now;
    controller.sync();
  });
  return controller;
}
