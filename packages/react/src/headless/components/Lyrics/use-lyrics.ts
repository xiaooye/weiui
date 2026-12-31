import { createLyricsController, type LyricsController, type LyricsLine } from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseLyricsOptions {
  /** The lines, in the order they are sung. */
  lines: readonly LyricsLine[];
  /** Where the song was, in seconds, as it last started, stopped or jumped. */
  position?: number;
  /** How fast it goes: 1 while it plays, 0 while it stands. @default 0 */
  rate?: number;
  /** Which one plays: with another the clock is set anew, though it begins where the last one did. */
  trackKey?: string | number;
  /** How much later than it says each line is sung, in seconds. @default 0 */
  offset?: number;
  /** How far down the view the line that is sung stays, from 0 to 1. @default 0.4 */
  eye?: number;
  label?: string;
  /** Called with where a line is sung, in seconds, as it is pressed. */
  onSeek?: (position: number) => void;
  onFollowChange?: (following: boolean) => void;
  /** The place of the line a reader looked for: brought to where the eye is, and marked. */
  foundLine?: number;
  /** Called with the place of the line a reader has scrolled to where the eye is. */
  onEyeLineChange?: (line: number | undefined) => void;
}

/** Core's words of a song, bound to the calling component. It always reads the options of the latest render. */
export function useLyrics(options: UseLyricsOptions): LyricsController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("lyrics");
  const [controller] = useCoreController(() =>
    createLyricsController({
      ...text,
      lines: () => latest.current.lines,
      position: () => latest.current.position,
      rate: () => latest.current.rate,
      trackKey: () => latest.current.trackKey,
      offset: () => latest.current.offset,
      eye: () => latest.current.eye,
      label: () => latest.current.label,
      // Read as it is now: whether there is one decides whether a line is a button.
      get onSeek() {
        return latest.current.onSeek;
      },
      foundLine: () => latest.current.foundLine,
      get onEyeLineChange() {
        return latest.current.onEyeLineChange;
      },
      onFollowChange: (following) => latest.current.onFollowChange?.(following),
    }),
  );
  return controller;
}
