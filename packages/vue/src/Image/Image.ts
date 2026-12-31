// Generated from packages/core/src/blueprint/components/image.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 37b09c08fd01495e
import {
  createImageController,
  cssLength,
  type ImageController,
  type ImageFit,
  imageNameOf,
  imageStrings,
  imageToneOf,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { glyph } from "../binding/glyphs";
import { useSync } from "../binding/page";
import { addStyle, partProps, useListens } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const ImageContext = /* @__PURE__ */ createContext<BindingOf<ImageController>>("Image");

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
export const Image = /* @__PURE__ */ defineComponent({
  name: "WuiImage",
  inheritAttrs: false,
  props: {
    /** The picture. Without it, the frame holds what stands in for it. */
    src: String,
    /** The same picture in other sizes, for the browser to choose from. */
    srcSet: String,
    /**
     * A colour or the `data:` URL of a tiny picture, blurred to fill the frame until the picture
     * is decoded.
     */
    placeholder: String,
    /** How wide the picture is shown, for the browser to choose from `srcSet`. */
    sizes: String,
    /** What the picture shows. Empty, it is decoration, and a screen reader passes over it. */
    alt: String,
    /**
     * The frame's width over its height: `3 / 4`, or `"16 / 9"`. The frame keeps it before the
     * picture comes and if it never does. Without it the picture keeps its own shape or, with
     * `fit` given as `cover` or `contain`, fills the box it is in.
     */
    ratio: { type: [Number, String] as PropType<number | string> },
    /**
     * How a picture of another shape sits in the frame: whole (`contain`), or filling it and cut
     * (`cover`). `auto` cuts one that is within a tenth of the frame's shape, and keeps any other
     * whole.
     */
    fit: { type: String as PropType<ImageFit>, default: "auto" },
    /** The part of the picture a cut keeps, as CSS `object-position`: `"50% 30%"`. */
    position: String,
    /** `lazy` waits until the picture is near the screen. */
    loading: { type: String as PropType<"lazy" | "eager">, default: "lazy" },
    /** For a picture the page is about: it is loaded at once, before the others. */
    priority: Boolean,
    /** Its width: pixels, or a CSS length. Default: all of its container's. */
    width: { type: [Number, String] as PropType<string | number> },
    /**
     * A name written in the place of a picture there is none of, or that did not load; the
     * `fallback` slot can stand in for it.
     */
    fallbackText: String,
    /** How `fallbackText` is written: across, or down as on a book, its first eight letters. */
    fallbackDirection: {
      type: String as PropType<"horizontal" | "vertical">,
      default: "horizontal",
    },
    /**
     * The colour behind `fallbackText`: the frame's own, or one of eight, always the same for the
     * same name.
     */
    fallbackTone: { type: String as PropType<"default" | "name">, default: "default" },
    /**
     * A few words in its top corner: how many, how long. A button where `onBadge` is given; the
     * `badge` slot can stand in for it.
     */
    badge: String,
    /** `danger` for what is about to end. */
    badgeTone: { type: String as PropType<"default" | "danger">, default: "default" },
    /** How far the reader has got, from 0 to 1: a line along its bottom edge, none at 0. */
    progress: Number,
    /** Out of focus and dimmed: the ground of the words that lie on it, in its own colors. */
    soft: Boolean,
    /** How much it is darkened, from 0 to 1, for what lies on it to be read. */
    scrim: Number,
    /** @remarks Its corners, from the theme; `none` for a picture that runs from edge to edge. */
    radius: {
      type: String as PropType<"none" | "sm" | "base" | "md" | "lg" | "full">,
      default: undefined,
    },
    /** @remarks `bottom` lets its lower part run out into the page, on a dark theme only. */
    fade: { type: String as PropType<"none" | "bottom">, default: undefined },
    /**
     * @remarks What a picture that does not fill the frame rests on. `white`, on a dark theme
     * too, for what was taken on white, as goods are: the picture has no edge then.
     */
    ground: { type: String as PropType<"sunken" | "white">, default: undefined },
  },
  emits: { retry: () => true, badge: () => true },
  slots: Object as SlotsType<{
    fallback?: () => VNode[];
    default?: () => VNode[];
    badge?: () => VNode[];
  }>,
  setup(supplied, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const fallback = { radius: "md", fade: "none", ground: "sunken" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.Image?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const picture = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createImageController({
        src: () => props.src,
        srcSet: () => props.srcSet,
        placeholder: () => props.placeholder,
        sizes: () => props.sizes,
        alt: () => props.alt,
        ratio: () => props.ratio,
        fit: () => props.fit,
        position: () => props.position,
        loading: () => props.loading,
        priority: () => props.priority,
        onRetry: listens("retry") ? () => emit("retry") : undefined,
        onBadge: listens("badge") ? () => emit("badge") : undefined,
      }),
    );
    ImageContext.provide(binding);
    whileOn(
      () => binding.read().isShown(),
      () => binding.read().appear(picture.value),
    );
    useSync(
      () => props.src,
      () => binding.read().reset(),
    );
    return () => {
      const controller = binding.read();
      return h(
        "span",
        addStyle(
          {
            ...partProps(controller.getRootProps(), attrs),
            class: [
              "wui-image",
              props.soft && "wui-image--soft",
              props.width !== undefined && "wui-image--sized",
              !(props.ratio !== undefined) && props.fit === "auto" && "wui-image--natural",
              !(props.ratio !== undefined) && !(props.fit === "auto") && "wui-image--fill",
              imageVariants.radius[props.radius],
              imageVariants.fade[props.fade],
              imageVariants.ground[props.ground],
              attrs.class,
            ],
          },
          { "--wui-image-width": cssLength(props.width), "--wui-image-ratio": props.ratio },
        ),
        [
          controller.isShown()
            ? [
                props.placeholder
                  ? h("span", { "aria-hidden": "true", class: "wui-image__placeholder" })
                  : null,
                h("img", {
                  ...partProps(controller.getPictureProps()),
                  ref: picture,
                  class: "wui-image__picture",
                }),
              ]
            : h(
                "span",
                {
                  ...partProps(controller.getFallbackProps(), {
                    "data-tone":
                      props.fallbackText !== undefined && props.fallbackTone === "name"
                        ? imageToneOf(props.fallbackText)
                        : undefined,
                  }),
                  class: "wui-image__fallback",
                },
                [
                  slots.fallback?.() ?? [
                    props.fallbackText !== undefined
                      ? h(
                          "span",
                          {
                            class: [
                              "wui-image__name",
                              props.fallbackDirection === "vertical" && "wui-image__name--vertical",
                            ],
                          },
                          imageNameOf(props.fallbackText, props.fallbackDirection),
                        )
                      : null,
                  ],
                  controller.isFailed() &&
                  !controller.isRetryable() &&
                  !(slots.fallback !== undefined || props.fallbackText !== undefined)
                    ? h(
                        "span",
                        { class: "wui-image__message" },
                        h(
                          "span",
                          { class: "wui-image__words" },
                          stringsOf(env, "image", imageStrings).failed,
                        ),
                      )
                    : null,
                ],
              ),
          controller.isRetryable()
            ? h(
                "button",
                { ...partProps(controller.getRetryProps()), class: "wui-image__retry" },
                h(
                  "span",
                  {
                    class: [
                      "wui-image__message",
                      (slots.fallback !== undefined || props.fallbackText !== undefined) &&
                        "wui-image__message--corner",
                    ],
                  },
                  [
                    glyph("retry"),
                    h("span", { class: "wui-image__words" }, [
                      props.alt ? [h("span", { class: "wui-sr-only" }, props.alt), " "] : null,
                      stringsOf(env, "image", imageStrings).retry,
                    ]),
                  ],
                ),
              )
            : null,
          props.scrim !== undefined
            ? h("span", addStyle({ class: "wui-image__scrim" }, { opacity: props.scrim }))
            : null,
          slots.default !== undefined
            ? h(
                "span",
                { ...partProps(controller.getLayerProps()), class: "wui-image__layer" },
                slots.default?.(),
              )
            : null,
          props.progress
            ? h(
                "span",
                addStyle(
                  { "aria-hidden": "true", class: "wui-image__progress" },
                  { "--wui-image-progress": props.progress },
                ),
              )
            : null,
          slots.badge !== undefined || props.badge !== undefined
            ? [
                listens("badge")
                  ? h(
                      "button",
                      {
                        ...partProps(controller.getBadgeProps()),
                        class: [
                          "wui-image__badge",
                          props.badgeTone === "danger" && "wui-image__badge--danger",
                        ],
                      },
                      slots.badge?.() ?? props.badge,
                    )
                  : h(
                      "span",
                      {
                        ...partProps(controller.getBadgeProps()),
                        class: [
                          "wui-image__badge",
                          props.badgeTone === "danger" && "wui-image__badge--danger",
                        ],
                      },
                      slots.badge?.() ?? props.badge,
                    ),
              ]
            : null,
        ],
      );
    };
  },
});
