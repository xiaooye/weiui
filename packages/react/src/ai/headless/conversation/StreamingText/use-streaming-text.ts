import {
  type AnnounceMode,
  type CitationRef,
  createStreamingTextController,
  type StreamingTextController,
} from "@weiui/core/ai";
import { useEffect, useLayoutEffect } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiConfig, useReducedMotion } from "../../shared/ai-provider";
import { useOptionalMessageContext } from "../Message/message-context";

export interface UseStreamingTextOptions {
  /** The root's ID. Generated when absent. */
  id?: string;
  /**
   * The text so far. A text that extends the last one is appended (only the open end is parsed
   * again); any other text starts over. Leave it out to drive the controller with `append`.
   */
  text?: string;
  /** Whether more text is coming. @default false */
  streaming?: boolean;
  /** `false` renders the text literally, in paragraphs (a user's message). @default true */
  markdown?: boolean;
  citations?: readonly CitationRef[];
  /** The number each source shows as, when the message numbers them. */
  sourceNumbers?: ReadonlyMap<string, number>;
  /** Added to a Markdown heading's level: `#` renders `h3`. @default 2 */
  headingOffset?: number;
  /** @default "_blank" */
  linkTarget?: "_blank" | "_self";
  /** @default ["https:", "http:", "mailto:"] */
  allowedProtocols?: readonly string[];
  /** When a link's host is shown after it. @default "mismatch" */
  linkHost?: "mismatch" | "always" | "never";
  /** Which images may load; the rest read as "Image: {alt}". @default none */
  allowImage?: (url: URL) => boolean;
  /** How the text is spoken; the provider's when absent. */
  announce?: AnnounceMode | "off";
  /** @default 1500 */
  announceInterval?: number;
  /** @default 1000 */
  announcePause?: number;
}

/**
 * Core's streaming text, bound to the calling component and to the nearest `AiProvider`. With
 * `text`, the text follows the prop; without it, call `append`, `syncStreaming` and `reset`.
 */
export function useStreamingText(options: UseStreamingTextOptions = {}): StreamingTextController {
  const generatedId = useId("streaming-text");
  const latest = useLatest(options);
  const config = useAiConfig();
  const latestConfig = useLatest(config);
  const reduced = useLatest(useReducedMotion());
  const message = useOptionalMessageContext();
  const [controller] = useCoreController(() =>
    createStreamingTextController({
      id: options.id ?? generatedId,
      initialText: options.text,
      streaming: options.streaming ?? false,
      markdown: () => latest.current.markdown ?? true,
      citations: () => latest.current.citations,
      sourceNumbers: () => latest.current.sourceNumbers,
      headingOffset: options.headingOffset,
      linkTarget: options.linkTarget,
      allowedProtocols: options.allowedProtocols,
      linkHost: options.linkHost,
      allowImage: options.allowImage,
      announce: () => latest.current.announce ?? latestConfig.current.announce,
      announceInterval: options.announceInterval,
      announcePause: options.announcePause,
      strings: () => latestConfig.current.strings,
      locale: () => latestConfig.current.locale,
      announcer: config.announcer,
      reducedMotion: () => reduced.current,
    }),
  );
  const { text, streaming = false } = options;
  // The text first, then the end of the stream: what is said at the end includes the last delta.
  useLayoutEffect(() => {
    if (text !== undefined) controller.setText(text);
    controller.syncStreaming(streaming);
  }, [controller, text, streaming]);
  // A message that arrived live says so once every layout effect has run (its own runs after ours).
  const arrived = message?.arrived;
  useEffect(() => {
    if (arrived?.current) controller.arrived();
  }, [controller, arrived]);
  useEffect(() => () => controller.dispose(), [controller]);
  return controller;
}
