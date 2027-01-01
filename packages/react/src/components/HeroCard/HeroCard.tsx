// Generated from packages/core/src/blueprint/components/hero-card.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated df1bf4b56191e204
"use client";
import { cssLength, feedCardStrings as feedCardDefaults, semanticPart } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactNode,
} from "react";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/**
 * The card a page opens with: a picture as its ground, a large title, a few words, how far along
 * it is, and up to three things to do.
 */
export interface HeroCardProps
  extends Omit<
    ComponentPropsWithoutRef<"section">,
    | "actions"
    | "children"
    | "corner"
    | "description"
    | "end"
    | "eyebrow"
    | "headingLevel"
    | "leading"
    | "leadingWidth"
    | "logo"
    | "picture"
    | "progress"
    | "progressLabel"
    | "size"
    | "soft"
    | "tint"
    | "title"
  > {
  /** Its heading; the `title` slot can stand in for it. */
  title?: string | ReactNode;
  /** The heading's level in the page's outline. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** A few words over the title: what kind it is. */
  eyebrow?: string | ReactNode;
  /** The words under the title, three lines of them. */
  description?: string | ReactNode;
  /** How far along it is, 0 to 1. */
  progress?: number;
  /** How far along it is in words ("12 minutes left"), read and shown. */
  progressLabel?: string;
  /**
   * `lg` keeps a height of its own for its picture, by the window's. `md` is as tall as its words,
   * with `leading` beside them in a narrow card too.
   */
  size?: "md" | "lg";
  /** How wide `leading` is; a number is pixels. Default: by the card's width. */
  leadingWidth?: string | number;
  /** Its picture is a ground of colour and no more: blurred, for a cover shown whole in `leading`. */
  soft?: boolean;
  /** Without a picture: the color of its ground. */
  tint?: string;
  /** The content of its `picture` slot. */
  picture?: ReactNode;
  /** The content of its `corner` slot. */
  corner?: ReactNode;
  /** The content of its `leading` slot. */
  leading?: ReactNode;
  /** The content of its `end` slot. */
  end?: ReactNode;
  /** The content of its `logo` slot. */
  logo?: ReactNode;
  /** The content of its `actions` slot. */
  actions?: ReactNode;
  /** More below its words, across the card: figures, a short list. */
  children?: ReactNode;
}

/**
 * The card a page opens with: a picture as its ground, a large title, a few words, how far along
 * it is, and up to three things to do.
 */
export const HeroCard = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, HeroCardProps>(function HeroCard(
    {
      title,
      headingLevel = 2,
      eyebrow,
      description,
      progress,
      progressLabel,
      size = "lg",
      leadingWidth,
      soft = false,
      tint,
      picture,
      corner,
      leading,
      end,
      logo,
      actions,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const feedCardStrings = useGroupStrings("feedCard", feedCardDefaults);
    const Tag = `h${headingLevel}` as const;
    const wuiHeroCardLeadingStyle = cssLength(leadingWidth);
    return (
      <section
        ref={ref}
        {...semanticPart("hero-card", "root")}
        {...rest}
        style={{
          ...style,
          ...(tint === undefined ? {} : { "--wui-hero-card-tint": tint }),
          ...(wuiHeroCardLeadingStyle === undefined
            ? {}
            : { "--wui-hero-card-leading": wuiHeroCardLeadingStyle }),
        }}
        className={cn(
          "wui-hero-card",
          (picture != null || tint != null) && "dark",
          picture != null && "wui-hero-card--pictured",
          picture != null && soft && "wui-hero-card--soft",
          leading != null && "wui-hero-card--led",
          end != null && "wui-hero-card--ended",
          !(picture != null || tint != null) && "wui-hero-card--plain",
          size !== undefined && `wui-hero-card--${size}`,
          className,
        )}
      >
        {picture != null ? <div className="wui-hero-card__picture">{picture}</div> : null}
        {corner != null ? <div className="wui-hero-card__corner">{corner}</div> : null}
        {leading != null ? <div className="wui-hero-card__leading">{leading}</div> : null}
        {end != null ? <div className="wui-hero-card__end">{end}</div> : null}
        {eyebrow != null || eyebrow != null ? (
          <div className="wui-hero-card__eyebrow">{eyebrow ?? eyebrow}</div>
        ) : null}
        <Tag className={cn("wui-hero-card__title", logo != null && "wui-sr-only")}>
          {title ?? title}
        </Tag>
        {logo != null ? <div className="wui-hero-card__logo">{logo}</div> : null}
        {description != null || description != null ? (
          <div className="wui-hero-card__description">{description ?? description}</div>
        ) : null}
        {progress != null ? (
          <div
            role="progressbar"
            aria-label={feedCardStrings.progress}
            aria-valuenow={Math.round(Math.min(1, Math.max(0, progress)) * 100)}
            aria-valuetext={progressLabel}
            style={
              {
                ...((Math.min(1, Math.max(0, progress)) * 100 === undefined
                  ? undefined
                  : `${Math.min(1, Math.max(0, progress)) * 100}%`) === undefined
                  ? {}
                  : {
                      "--wui-hero-card-progress":
                        Math.min(1, Math.max(0, progress)) * 100 === undefined
                          ? undefined
                          : `${Math.min(1, Math.max(0, progress)) * 100}%`,
                    }),
              } as CSSProperties
            }
            className="wui-hero-card__progress"
          >
            {progressLabel}
          </div>
        ) : null}
        {actions != null ? <div className="wui-hero-card__actions">{actions}</div> : null}
        {children != null ? <div className="wui-hero-card__content">{children}</div> : null}
      </section>
    );
  }),
  { displayName: "HeroCard" },
);
