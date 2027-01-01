// Generated from packages/core/src/blueprint/components/lyrics.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 77129c1ea37ae5e5
"use client";
import {
  type LyricsController,
  type LyricsLine,
  lyricsStrings as lyricsDefaults,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useLyrics } from "../../headless/components/Lyrics/use-lyrics";
import { useFollowing } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { refWith } from "../../headless/utils/merge-refs";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Lyrics gives its parts: a new object each render, so that each reads the controller afresh. */
const LyricsContext = /* @__PURE__ */ createContext<{
  readonly controller: LyricsController;
} | null>(null);

/**
 * The words of a song in the height it is given: the line that is sung stays where the eye is
 * until the reader scrolls. It goes on by itself from `position` at `rate`: give it a new
 * position only as the song starts, stops or jumps, and another `trackKey` for another song.
 */
export interface LyricsProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "eye"
    | "foundLine"
    | "label"
    | "large"
    | "lines"
    | "offset"
    | "onEyeLineChange"
    | "onFollowChange"
    | "onSeek"
    | "position"
    | "rate"
    | "trackKey"
  > {
  /** The lines, in the order they are sung. */
  lines: readonly LyricsLine[];
  /** Where the song was, in seconds, as it last started, stopped or jumped. */
  position?: number;
  /** How fast it goes: 1 while it plays, 0 while it stands. It goes on by itself. */
  rate?: number;
  /** Which one plays: with another the clock is set anew, though it begins where the last one did. */
  trackKey?: string | number;
  /** How much later than it says each line is sung, in seconds; earlier below 0. */
  offset?: number;
  /** How far down the view the line that is sung stays, from 0 to 1. */
  eye?: number;
  /** What it is, for a screen reader. */
  label?: string;
  /**
   * The place of the line a reader looked for, from 0: brought to where the eye is, and marked. The
   * line that is sung is let go of.
   */
  foundLine?: number;
  /** Larger letters, for a page of their own. */
  large?: boolean;
  /** Called with where a line is sung, in seconds, as it is pressed: a line is a button then. */
  onSeek?: (position: number) => void;
  /** Handles the followChange event. */
  onFollowChange?: (following: boolean) => void;
  /**
   * Called with the place of the line a reader has scrolled to where the eye is, which is marked,
   * to play from there; with none once the line that is sung is followed again.
   */
  onEyeLineChange?: (line: number | undefined) => void;
  /** What stands over the lines: a note, who wrote them. */
  children?: ReactNode;
}

/** Its element, with what its owner may call on it. */
export type LyricsHandle = HTMLDivElement & Pick<LyricsController, "resume">;

/**
 * The words of a song in the height it is given: the line that is sung stays where the eye is
 * until the reader scrolls. It goes on by itself from `position` at `rate`: give it a new
 * position only as the song starts, stops or jumps, and another `trackKey` for another song.
 */
export const Lyrics = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<LyricsHandle, LyricsProps>(function Lyrics(
    {
      lines,
      position,
      rate = 0,
      trackKey,
      offset = 0,
      eye = 0.4,
      label,
      foundLine,
      large = false,
      onSeek,
      onFollowChange,
      onEyeLineChange,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const lyricsStrings = useGroupStrings("lyrics", lyricsDefaults);
    const viewportRef = useRef<HTMLDivElement>(null);
    const controller = useLyrics({
      lines,
      position,
      rate,
      trackKey,
      offset,
      eye,
      label,
      onSeek: onSeek !== undefined ? (position: number) => onSeek?.(position) : undefined,
      onFollowChange: (following: boolean) => onFollowChange?.(following),
      foundLine,
      onEyeLineChange:
        onEyeLineChange !== undefined
          ? (line: number | undefined) => onEyeLineChange?.(line)
          : undefined,
    });
    useEffect(() => {
      const release: unknown = controller.watch(viewportRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const effect1 = controller.getRules();
    useFollowing(effect1, () => controller.sync());
    const effect2 = foundLine;
    useFollowing(effect2, () => controller.showFound());
    const handleRef = useMemo(
      () =>
        refWith<HTMLDivElement, Pick<LyricsController, "resume">>(ref, {
          resume: controller.resume,
        }),
      [ref, controller],
    );
    return (
      <LyricsContext.Provider value={{ controller }}>
        <div
          ref={handleRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn(
            "wui-lyrics",
            large && "wui-lyrics--lg",
            controller.isTimed() && "wui-lyrics--timed",
            className,
          )}
        >
          <div
            ref={viewportRef}
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getViewportProps())}
            className="wui-lyrics__viewport"
          >
            {children}
            {lines.map((line, place) => (
              <Fragment key={line.id ?? place}>
                {controller.canSeek(line) ? (
                  <button
                    {...domProps<ComponentPropsWithoutRef<"button">>(controller.getLineProps(line))}
                    className="wui-lyrics__line"
                  >
                    <span className="wui-lyrics__text">
                      {line.words != null
                        ? line.words.map((word, nth) => (
                            <Fragment key={word.id ?? nth}>
                              <span
                                {...domProps<ComponentPropsWithoutRef<"span">>(
                                  controller.getWordProps(),
                                )}
                              >
                                {word.text}
                              </span>
                            </Fragment>
                          ))
                        : line.text}
                    </span>
                    {line.translation != null ? (
                      <span
                        {...domProps<ComponentPropsWithoutRef<"span">>(
                          controller.getTranslationProps(),
                        )}
                        className="wui-lyrics__translation"
                      >
                        {line.translation}
                      </span>
                    ) : null}
                  </button>
                ) : (
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(controller.getLineProps(line))}
                    className="wui-lyrics__line"
                  >
                    <span className="wui-lyrics__text">
                      {line.words != null
                        ? line.words.map((word, nth) => (
                            <Fragment key={word.id ?? nth}>
                              <span
                                {...domProps<ComponentPropsWithoutRef<"span">>(
                                  controller.getWordProps(),
                                )}
                              >
                                {word.text}
                              </span>
                            </Fragment>
                          ))
                        : line.text}
                    </span>
                    {line.translation != null ? (
                      <span
                        {...domProps<ComponentPropsWithoutRef<"span">>(
                          controller.getTranslationProps(),
                        )}
                        className="wui-lyrics__translation"
                      >
                        {line.translation}
                      </span>
                    ) : null}
                  </div>
                )}
              </Fragment>
            ))}
          </div>
          {controller.isTimed() && !controller.getState().following ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getResumeProps())}
              className="wui-lyrics__resume"
            >
              <span aria-hidden="true">{"▾"}</span>
              <span>{lyricsStrings.resume}</span>
            </button>
          ) : null}
        </div>
      </LyricsContext.Provider>
    );
  }),
  { displayName: "Lyrics" },
);
