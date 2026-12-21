import {
  type CodeBlockController,
  createCodeBlockController,
  type HighlightToken,
} from "@weiui/core/ai";
import { useEffect } from "react";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../../../headless/hooks/use-diagnostics";
import { useId } from "../../../../headless/hooks/use-id";
import { useAiConfig, useReducedMotion } from "../../shared/ai-provider";

export interface UseCodeBlockOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  code: string;
  /** Shown only when it matches `[A-Za-z0-9+#._-]{1,32}`. */
  language?: string;
  /** Whether more code is coming. @default false */
  streaming?: boolean;
  /** Whether lines wrap, when the owner holds it. */
  wrap?: boolean;
  /** @default false */
  defaultWrap?: boolean;
  onWrapChange?: (wrap: boolean) => void;
  /** An outside highlighter: tokens per line, never HTML. Runs once streaming has ended. */
  highlight?: (
    code: string,
    language: string | undefined,
  ) => readonly (readonly HighlightToken[])[] | undefined;
  /** @default navigator.clipboard.writeText */
  copyText?: (text: string) => Promise<void> | void;
  /** How long Copy says "Copied", in milliseconds. @default 2000 */
  copiedDuration?: number;
  onCopy?: (text: string) => void;
}

/** Core's code block, bound to the calling component and to the nearest `AiProvider`. */
export function useCodeBlock(options: UseCodeBlockOptions): CodeBlockController {
  const generatedId = useId("code-block");
  const latest = useLatest(options);
  const config = useAiConfig();
  const latestConfig = useLatest(config);
  const reduced = useLatest(useReducedMotion());
  useOwnerHeldDiagnostics("CodeBlock", options, [["wrap", "onWrapChange"]]);
  const [controller] = useCoreController(() =>
    createCodeBlockController({
      id: options.id ?? generatedId,
      code: () => latest.current.code,
      language: () => latest.current.language,
      streaming: () => latest.current.streaming ?? false,
      wrap: () => latest.current.wrap,
      defaultWrap: options.defaultWrap,
      onWrapChange: (wrap) => latest.current.onWrapChange?.(wrap),
      highlight:
        options.highlight === undefined
          ? undefined
          : (code, language) => latest.current.highlight?.(code, language),
      copyText:
        options.copyText === undefined
          ? undefined
          : (text) => (latest.current.copyText ?? (() => {}))(text),
      copiedDuration: options.copiedDuration,
      onCopy: (text) => latest.current.onCopy?.(text),
      strings: () => latestConfig.current.strings,
      locale: () => latestConfig.current.locale,
      announcer: config.announcer,
      reducedMotion: () => reduced.current,
    }),
  );
  useEffect(() => () => controller.dispose(), [controller]);
  return controller;
}
