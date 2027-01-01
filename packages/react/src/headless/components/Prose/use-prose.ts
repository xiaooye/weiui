import { createProseController, type ProseController, type ProsePhrase } from "@weiui/core";
import { useEffect } from "react";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseProseOptions {
  /**
   * The words to mark, as the sentence being read aloud: `from` one character up to another,
   * counted through the article's text, where a paragraph follows another with nothing between.
   */
  mark?: ProsePhrase;
  /**
   * Its phrases, counted as `mark` is: `onPhrase` then tells the place in this list. Without them,
   * each sentence of a block is one.
   */
  phrases?: readonly ProsePhrase[];
  /**
   * Called when a phrase is pressed, with which it is, from 0, and where: not for a press on a link
   * or a control in it, nor for one that selects words or lets go of them.
   */
  onPhrase?: (index: number, phrase: ProsePhrase) => void;
}

/**
 * Core's article, bound to the calling component: it renders again as words are selected, and the
 * controller always reads the options of the latest render. The component calls `drawMark` with
 * the article's element as `getMark` changes, and `watchSelection` while it shows something beside
 * the selected words.
 */
export function useProse(options: UseProseOptions): ProseController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("prose");
  const [controller] = useCoreController(() =>
    createProseController({
      ...text,
      mark: () => latest.current.mark,
      phrases: () => latest.current.phrases,
      // Read as it is now: only with one does the article hear presses.
      get onPhrase() {
        return latest.current.onPhrase;
      },
    }),
  );
  useEffect(() => () => controller.clearMark(), [controller]);
  return controller;
}
