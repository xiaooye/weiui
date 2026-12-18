import {
  type AnnounceMode,
  createMessageListController,
  type MessageListController,
} from "@weiui/core/ai";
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
 * Core's message list, bound to the calling component and to the nearest `AiProvider`. Its
 * caller tells it `sync()` after the messages have rendered (a message knows whether it arrived
 * live by comparing its place with the count the list last saw), and gives it the page to
 * `observe`.
 */
export function useMessageList(options: UseMessageListOptions): MessageListController {
  const generatedId = useId("message-list");
  const latest = useLatest(options);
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
      onLeave:
        options.onLeave === undefined
          ? undefined
          : (direction) => latest.current.onLeave?.(direction),
      strings: () => latestConfig.current.strings,
      locale: () => latestConfig.current.locale,
      announcer: config.announcer,
      reducedMotion: () => reduced.current,
    }),
  );
  return controller;
}
