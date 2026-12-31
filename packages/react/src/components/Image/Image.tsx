// Generated from packages/core/src/blueprint/components/image.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 1ad079559a9227a0
"use client";
import {
  cssLength,
  type ImageController,
  type ImageFit,
  imageStrings as imageDefaults,
  imageNameOf,
  imageToneOf,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
} from "react";
import { useImage } from "../../headless/components/Image/use-image";
import { useFollowing } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { useGroupStrings, useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Image gives its parts: a new object each render, so that each reads the controller afresh. */
const ImageContext = /* @__PURE__ */ createContext<{ readonly controller: ImageController } | null>(
  null,
);

/** The classes of Image's variants, by prop and value. */
const imageVariants = {
  radius: {
    none: "wui-image--radius-none",
    sm: "wui-image--radius-sm",
    base: "wui-image--radius-base",
    md: "",
    lg: "wui-image--radius-lg",
    full: "wui-image--radius-full",
  },
  fade: { none: "", bottom: "wui-image--fade-bottom" },
  ground: { sunken: "", white: "wui-image--ground-white" },
} as const;

/**
 * A picture in a frame that keeps its size before the picture comes, once it has, and if it never
 * does.
 */
export interface ImageProps
  extends Omit<
    ComponentPropsWithoutRef<"span">,
    | "alt"
    | "badge"
    | "badgeTone"
    | "children"
    | "fade"
    | "fallback"
    | "fallbackDirection"
    | "fallbackText"
    | "fallbackTone"
    | "fit"
    | "ground"
    | "loading"
    | "onBadge"
    | "onRetry"
    | "placeholder"
    | "position"
    | "priority"
    | "progress"
    | "radius"
    | "ratio"
    | "scrim"
    | "sizes"
    | "soft"
    | "src"
    | "srcSet"
    | "width"
  > {
  /** The picture. Without it, the frame holds what stands in for it. */
  src?: string;
  /** The same picture in other sizes, for the browser to choose from. */
  srcSet?: string;
  /**
   * A colour or the `data:` URL of a tiny picture, blurred to fill the frame until the picture is
   * decoded.
   */
  placeholder?: string;
  /** How wide the picture is shown, for the browser to choose from `srcSet`. */
  sizes?: string;
  /** What the picture shows. Empty, it is decoration, and a screen reader passes over it. */
  alt?: string;
  /**
   * The frame's width over its height: `3 / 4`, or `"16 / 9"`. The frame keeps it before the
   * picture comes and if it never does. Without it the picture keeps its own shape or, with `fit`
   * given as `cover` or `contain`, fills the box it is in.
   */
  ratio?: number | string;
  /**
   * How a picture of another shape sits in the frame: whole (`contain`), or filling it and cut
   * (`cover`). `auto` cuts one that is within a tenth of the frame's shape, and keeps any other
   * whole.
   */
  fit?: ImageFit;
  /** The part of the picture a cut keeps, as CSS `object-position`: `"50% 30%"`. */
  position?: string;
  /** `lazy` waits until the picture is near the screen. */
  loading?: "lazy" | "eager";
  /** For a picture the page is about: it is loaded at once, before the others. */
  priority?: boolean;
  /** Its width: pixels, or a CSS length. Default: all of its container's. */
  width?: string | number;
  /**
   * A name written in the place of a picture there is none of, or that did not load; the `fallback`
   * slot can stand in for it.
   */
  fallbackText?: string;
  /** How `fallbackText` is written: across, or down as on a book, its first eight letters. */
  fallbackDirection?: "horizontal" | "vertical";
  /**
   * The colour behind `fallbackText`: the frame's own, or one of eight, always the same for the
   * same name.
   */
  fallbackTone?: "default" | "name";
  /**
   * A few words in its top corner: how many, how long. A button where `onBadge` is given; the
   * `badge` slot can stand in for it.
   */
  badge?: string | ReactNode;
  /** `danger` for what is about to end. */
  badgeTone?: "default" | "danger";
  /** How far the reader has got, from 0 to 1: a line along its bottom edge, none at 0. */
  progress?: number;
  /** Out of focus and dimmed: the ground of the words that lie on it, in its own colors. */
  soft?: boolean;
  /** How much it is darkened, from 0 to 1, for what lies on it to be read. */
  scrim?: number;
  /** @remarks Its corners, from the theme; `none` for a picture that runs from edge to edge. */
  radius?: "none" | "sm" | "base" | "md" | "lg" | "full";
  /** @remarks `bottom` lets its lower part run out into the page, on a dark theme only. */
  fade?: "none" | "bottom";
  /**
   * @remarks What a picture that does not fill the frame rests on. `white`, on a dark theme too,
   * for what was taken on white, as goods are: the picture has no edge then.
   */
  ground?: "sunken" | "white";
  /** Called when the reader asks for a picture that did not load again. */
  onRetry?: () => void;
  /** Called when the badge on the picture is pressed. Without it, the badge is only text. */
  onBadge?: () => void;
  /** The content of its `fallback` slot. */
  fallback?: ReactNode;
  /**
   * A layer over the picture, cut to its corners: a sign that it plays, a line of text with a
   * button.
   */
  children?: ReactNode;
}

/**
 * A picture in a frame that keeps its size before the picture comes, once it has, and if it never
 * does.
 */
export const Image = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, ImageProps>(function Image(
    {
      src,
      srcSet,
      placeholder,
      sizes,
      alt,
      ratio,
      fit = "auto",
      position,
      loading = "lazy",
      priority = false,
      width,
      fallbackText,
      fallbackDirection = "horizontal",
      fallbackTone = "default",
      badge,
      badgeTone = "default",
      progress,
      soft = false,
      scrim,
      radius: suppliedRadius,
      fade: suppliedFade,
      ground: suppliedGround,
      onRetry,
      onBadge,
      fallback,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.Image;
    const radius = suppliedRadius === undefined ? (configured?.radius ?? "md") : suppliedRadius;
    const fade = suppliedFade === undefined ? (configured?.fade ?? "none") : suppliedFade;
    const ground = suppliedGround === undefined ? (configured?.ground ?? "sunken") : suppliedGround;
    const imageStrings = useGroupStrings("image", imageDefaults);
    const pictureRef = useRef<HTMLImageElement>(null);
    const controller = useImage({
      src,
      srcSet,
      placeholder,
      sizes,
      alt,
      ratio,
      fit,
      position,
      loading,
      priority,
      onRetry: onRetry !== undefined ? () => onRetry?.() : undefined,
      onBadge: onBadge !== undefined ? () => onBadge?.() : undefined,
    });
    const effect0 = controller.isShown();
    useEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = controller.appear(pictureRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect0]);
    const effect1 = src;
    useFollowing(effect1, () => controller.reset());
    const wuiImageWidthStyle = cssLength(width);
    return (
      <ImageContext.Provider value={{ controller }}>
        <span
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"span">>(controller.getRootProps(), {
            ...rest,
            style: {
              ...style,
              ...(wuiImageWidthStyle === undefined
                ? {}
                : { "--wui-image-width": wuiImageWidthStyle }),
              ...(ratio === undefined ? {} : { "--wui-image-ratio": ratio }),
            },
          })}
          className={cn(
            "wui-image",
            soft && "wui-image--soft",
            width != null && "wui-image--sized",
            !(ratio != null) && fit === "auto" && "wui-image--natural",
            !(ratio != null) && !(fit === "auto") && "wui-image--fill",
            imageVariants.radius[radius],
            imageVariants.fade[fade],
            imageVariants.ground[ground],
            className,
          )}
        >
          {controller.isShown() ? (
            <>
              {placeholder ? <span aria-hidden="true" className="wui-image__placeholder" /> : null}
              <img
                ref={pictureRef}
                alt=""
                {...domProps<ComponentPropsWithoutRef<"img">>(controller.getPictureProps())}
                className="wui-image__picture"
              />
            </>
          ) : (
            <span
              {...domProps<
                ComponentPropsWithoutRef<"span"> &
                  Record<`data-${string}`, string | number | undefined>
              >(controller.getFallbackProps(), {
                "data-tone":
                  fallbackText != null && fallbackTone === "name"
                    ? imageToneOf(fallbackText)
                    : undefined,
              })}
              className="wui-image__fallback"
            >
              {fallback ??
                (fallbackText != null ? (
                  <span
                    className={cn(
                      "wui-image__name",
                      fallbackDirection === "vertical" && "wui-image__name--vertical",
                    )}
                  >
                    {imageNameOf(fallbackText, fallbackDirection)}
                  </span>
                ) : null)}
              {controller.isFailed() &&
              !controller.isRetryable() &&
              !(fallback != null || fallbackText != null) ? (
                <span className="wui-image__message">
                  <span className="wui-image__words">{imageStrings.failed}</span>
                </span>
              ) : null}
            </span>
          )}
          {controller.isRetryable() ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getRetryProps())}
              className="wui-image__retry"
            >
              <span
                className={cn(
                  "wui-image__message",
                  (fallback != null || fallbackText != null) && "wui-image__message--corner",
                )}
              >
                {
                  <svg
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    aria-hidden="true"
                    focusable="false"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
                    <path d="M21 3v5h-5" />
                    <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
                    <path d="M3 21v-5h5" />
                  </svg>
                }
                <span className="wui-image__words">
                  {alt ? (
                    <>
                      <span className="wui-sr-only">{alt}</span>{" "}
                    </>
                  ) : null}
                  {imageStrings.retry}
                </span>
              </span>
            </button>
          ) : null}
          {scrim != null ? (
            <span
              style={{ ...(scrim === undefined ? {} : { opacity: scrim }) }}
              className="wui-image__scrim"
            />
          ) : null}
          {children != null ? (
            <span
              {...domProps<ComponentPropsWithoutRef<"span">>(controller.getLayerProps())}
              className="wui-image__layer"
            >
              {children}
            </span>
          ) : null}
          {progress ? (
            <span
              aria-hidden="true"
              style={
                {
                  ...(progress === undefined ? {} : { "--wui-image-progress": progress }),
                } as CSSProperties
              }
              className="wui-image__progress"
            />
          ) : null}
          {badge != null || badge != null ? (
            onBadge !== undefined ? (
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getBadgeProps())}
                className={cn(
                  "wui-image__badge",
                  badgeTone === "danger" && "wui-image__badge--danger",
                )}
              >
                {badge ?? badge}
              </button>
            ) : (
              <span
                {...domProps<ComponentPropsWithoutRef<"span">>(controller.getBadgeProps())}
                className={cn(
                  "wui-image__badge",
                  badgeTone === "danger" && "wui-image__badge--danger",
                )}
              >
                {badge ?? badge}
              </span>
            )
          ) : null}
        </span>
      </ImageContext.Provider>
    );
  }),
  { displayName: "Image" },
);
