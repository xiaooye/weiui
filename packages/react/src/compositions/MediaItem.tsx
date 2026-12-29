"use client";

import { forwardRef, type ReactNode } from "react";
import { Image, type ImageProps } from "../components/Image";
import { ListItem, type ListItemProps } from "../components/ListItem";

/** The reserved box passed to a custom renderer, including before any image has arrived. */
export interface MediaFrame {
  ratio: NonNullable<ImageProps["ratio"]>;
  width: NonNullable<ImageProps["width"]>;
  fit: NonNullable<ImageProps["fit"]>;
  progress?: number;
}

export interface MediaItemProps extends Omit<ListItemProps, "leading" | "title"> {
  title: ReactNode;
  /** Pass image data, or let a private loader keep its own fetching and access checks. */
  image: Omit<ImageProps, keyof MediaFrame> | ((frame: MediaFrame) => ReactNode) | null;
  /** Defaults to a square; the ratio is width divided by height. */
  ratio?: ImageProps["ratio"];
  /** Rows reserve 64px; bare and cover variants fill their track. */
  width?: ImageProps["width"];
  fit?: ImageProps["fit"];
  /** Completion as a fraction, not a percent. Supply text for time or pages instead of percent. */
  progress?: number;
  progressLabel?: string;
}

/** A picture row or tile with separate primary, media and trailing actions. */
export const MediaItem = /* @__PURE__ */ forwardRef<HTMLDivElement, MediaItemProps>(
  function MediaItem(
    {
      image,
      title,
      variant = "row",
      ratio = 1,
      width = variant === "row" ? 64 : "100%",
      fit = "contain",
      progress,
      progressLabel,
      ...item
    },
    ref,
  ) {
    const fraction =
      progress != null && Number.isFinite(progress)
        ? Math.max(0, Math.min(1, progress))
        : undefined;
    const frame = { ratio, width, fit, progress: fraction };
    const picture =
      image === null ? null : typeof image === "function" ? (
        image(frame)
      ) : (
        <Image
          alt=""
          fallbackText={typeof title === "string" ? title : undefined}
          radius={variant === "row" ? "sm" : "lg"}
          {...frame}
          {...image}
        />
      );
    const label =
      progressLabel ?? (fraction == null ? undefined : `${Math.round(fraction * 100)}%`);
    return (
      <ListItem
        ref={ref}
        {...item}
        variant={variant}
        leading={picture}
        title={
          label ? (
            <>
              {title}
              <span className="wui-sr-only"> {label}</span>
            </>
          ) : (
            title
          )
        }
      />
    );
  },
);
