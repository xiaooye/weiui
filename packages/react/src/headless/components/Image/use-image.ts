import { createImageController, type ImageController, type ImageFit } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseImageOptions {
  /** The picture. Without it, the frame holds what stands in for it. */
  src?: string;
  /** The same picture in other sizes, for the browser to choose from. */
  srcSet?: string;
  /** A colour or a tiny picture's `data:` URL, shown until the picture is decoded. */
  placeholder?: string;
  /** How wide the picture is shown, for the browser to choose from `srcSet`. */
  sizes?: string;
  /** What the picture shows. Empty, it is decoration, and a screen reader passes over it. */
  alt?: string;
  /** The frame's width over its height: `3 / 4`, or `"16 / 9"`. */
  ratio?: number | string;
  /** How a picture of another shape sits in the frame. @default "auto" */
  fit?: ImageFit;
  /** The part of the picture a cut keeps, as CSS `object-position`: `"50% 30%"`. */
  position?: string;
  /** `lazy` waits until the picture is near the screen. @default "lazy" */
  loading?: "lazy" | "eager";
  /** For a picture the page is about: it is loaded at once, before the others. */
  priority?: boolean;
  /** Called when the reader asks for a picture that did not load again. */
  onRetry?: () => void;
  /** Called when the badge on the picture is pressed. Without it, the badge is only text. */
  onBadge?: () => void;
}

/**
 * Core's image, bound to the calling component: it renders again as the picture comes or fails, and
 * the controller always reads the options of the latest render. The component calls `appear` with
 * the `<img>` once it is on the page, and `reset` when the source has changed.
 */
export function useImage(options: UseImageOptions): ImageController {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createImageController({
      src: () => latest.current.src,
      srcSet: () => latest.current.srcSet,
      placeholder: () => latest.current.placeholder,
      sizes: () => latest.current.sizes,
      alt: () => latest.current.alt,
      ratio: () => latest.current.ratio,
      fit: () => latest.current.fit ?? "auto",
      position: () => latest.current.position,
      loading: () => latest.current.loading ?? "lazy",
      priority: () => latest.current.priority ?? false,
      // Read as they are now: whether there is one decides what is a button.
      get onRetry() {
        return latest.current.onRetry;
      },
      get onBadge() {
        return latest.current.onBadge;
      },
    }),
  );
  return controller;
}
