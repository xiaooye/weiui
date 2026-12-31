// Generated from packages/core/src/blueprint/components/media-bar.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated ef3c7ae93297a394
"use client";
import type { MediaBarController } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
} from "react";
import { useMediaBar } from "../../headless/components/MediaBar/use-media-bar";
import { useFollowing } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";
import { Slider } from "../Slider/Slider";

/** What MediaBar gives its parts: a new object each render, so that each reads the controller afresh. */
const MediaBarContext = /* @__PURE__ */ createContext<{
  readonly controller: MediaBarController;
} | null>(null);

/**
 * What plays, at the foot of an application, in an AppShellDock or anywhere. `onOpen` answers a
 * press on it, `onPrevious` and `onNext` a swipe sideways; give buttons for them too, since not
 * everyone can swipe.
 */
export interface MediaBarProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "aside"
    | "children"
    | "cover"
    | "coverSize"
    | "description"
    | "duration"
    | "formatValueText"
    | "middle"
    | "onNext"
    | "onOpen"
    | "onPrevious"
    | "onSeek"
    | "openLabel"
    | "position"
    | "rate"
    | "showTime"
    | "title"
    | "trackKey"
  > {
  /** Where it was, in seconds, as it last started, stopped or jumped. It goes on by itself. */
  position?: number;
  /** How long it is, in seconds. */
  duration?: number;
  /** How fast it goes: 1 while it plays, 0 while it stands. */
  rate?: number;
  /** Which one plays: with another the clock is set anew, though it begins where the last one did. */
  trackKey?: string | number;
  /** A time on its line as a screen reader says it: "1 minute 24 of 3 minutes 58". */
  formatValueText?: (seconds: number) => string;
  /** What plays. */
  title?: string | ReactNode;
  /** Whose it is: a fainter line under it. */
  description?: string | ReactNode;
  /** What a press on it does, read after its name ("open the player"). */
  openLabel?: string;
  /** How wide its cover is, in pixels. */
  coverSize?: number;
  /** How much has gone by and how long it is, where there is room. */
  showTime?: boolean;
  /** Handles the open event. */
  onOpen?: () => void;
  /** What a finger that swipes the words towards the end of the line asks for: the one before. */
  onPrevious?: () => void;
  /** What a finger that swipes the words towards the start of the line asks for: the next one. */
  onNext?: () => void;
  /** Called with where a reader puts its line, in seconds. */
  onSeek?: (seconds: number) => void;
  /** The content of its `cover` slot. */
  cover?: ReactNode;
  /** The content of its `aside` slot. */
  aside?: ReactNode;
  /** The content of its `middle` slot. */
  middle?: ReactNode;
  /**
   * Its few buttons at the end: play, the next one. Each keeps its own press. On a computer the
   * main ones go in `middle`, and what belongs to the title, a heart, in `aside`.
   */
  children?: ReactNode;
}

/**
 * What plays, at the foot of an application, in an AppShellDock or anywhere. `onOpen` answers a
 * press on it, `onPrevious` and `onNext` a swipe sideways; give buttons for them too, since not
 * everyone can swipe.
 */
export const MediaBar = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, MediaBarProps>(function MediaBar(
    {
      position,
      duration,
      rate = 0,
      trackKey,
      formatValueText,
      title,
      description,
      openLabel,
      coverSize = 40,
      showTime = false,
      onOpen,
      onPrevious,
      onNext,
      onSeek,
      cover,
      aside,
      middle,
      "aria-label": attrAriaLabel,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const wordsRef = useRef<HTMLDivElement>(null);
    const timeRef = useRef<HTMLSpanElement>(null);
    const controller = useMediaBar({
      position,
      duration,
      rate,
      trackKey,
      formatValueText,
      onPrevious: onPrevious !== undefined ? () => onPrevious?.() : undefined,
      onNext: onNext !== undefined ? () => onNext?.() : undefined,
      onSeek: (seconds: number) => onSeek?.(seconds),
    });
    useEffect(() => {
      const release: unknown = controller.holdSwipe(wordsRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller]);
    const effect1 = showTime ? controller.getRules() : undefined;
    useFollowing(effect1, () => controller.holdTime(timeRef.current));
    return (
      <MediaBarContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), {
            "aria-label": attrAriaLabel,
            ...rest,
            style: {
              ...style,
              ...(coverSize === undefined ? {} : { "--wui-media-bar-cover": coverSize }),
            },
          })}
          className={cn("wui-media-bar", middle != null && "wui-media-bar--middle", className)}
        >
          <div ref={wordsRef} className="wui-media-bar__words">
            {cover != null ? <div className="wui-media-bar__cover">{cover}</div> : null}
            {onOpen !== undefined ? (
              <button
                type="button"
                onClick={() => {
                  onOpen?.();
                }}
                className="wui-media-bar__open"
              >
                <span className="wui-media-bar__title">{title ?? title}</span>
                {description != null || description != null ? (
                  <span className="wui-media-bar__description">{description ?? description}</span>
                ) : null}
                {openLabel != null ? <span className="wui-sr-only">{openLabel}</span> : null}
              </button>
            ) : (
              <div className="wui-media-bar__open">
                <span className="wui-media-bar__title">{title ?? title}</span>
                {description != null || description != null ? (
                  <span className="wui-media-bar__description">{description ?? description}</span>
                ) : null}
              </div>
            )}
            {aside != null ? (
              <div data-part="actions" className="wui-media-bar__aside">
                {aside}
              </div>
            ) : null}
          </div>
          {middle != null ? (
            <div data-part="actions" className="wui-media-bar__middle">
              {middle}
            </div>
          ) : null}
          {showTime || children != null ? (
            <div className="wui-media-bar__end">
              {showTime ? (
                <div className="wui-media-bar__time">
                  <span ref={timeRef} />
                  <span aria-hidden="true">{"/"}</span>
                  <span>{controller.getDurationText()}</span>
                </div>
              ) : null}
              {children != null ? (
                <div data-part="actions" className="wui-media-bar__actions">
                  {children}
                </div>
              ) : null}
            </div>
          ) : null}
          {duration != null ? (
            <div className="wui-media-bar__line">
              <Slider
                variant="line"
                label={controller.getProgressLabel()}
                value={position ?? 0}
                max={duration}
                rate={rate ?? 0}
                readOnly={!(onSeek !== undefined)}
                trackKey={trackKey}
                formatValueText={controller.formatValueText}
                formatHint={controller.formatTime}
                showTooltip={onSeek !== undefined}
                onValueCommit={controller.seek}
              />
            </div>
          ) : null}
        </div>
      </MediaBarContext.Provider>
    );
  }),
  { displayName: "MediaBar" },
);
