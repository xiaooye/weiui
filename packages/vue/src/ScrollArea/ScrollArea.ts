// Generated from packages/core/src/blueprint/components/scroll-area.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 82790219c45c79da
import {
  createScrollAreaController,
  cssLength,
  type ScrollAreaController,
  type ScrollAxis,
  type ScrollFollow,
  type ScrollPlace,
  type ScrollPull,
  type SpacingInset,
  scrollAreaStrings,
  spacingInset,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { glyph } from "../binding/glyphs";
import { useSync } from "../binding/page";
import { addStyle, partProps, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";
import { Spinner } from "../Spinner/Spinner";

export const ScrollAreaContext =
  /* @__PURE__ */ createContext<BindingOf<ScrollAreaController>>("ScrollArea");

/**
 * A part of the page that scrolls by itself. It fills the height it is given, and remembers which
 * item its reader was at.
 */
export const ScrollArea = /* @__PURE__ */ defineComponent({
  name: "WuiScrollArea",
  inheritAttrs: false,
  props: {
    /** Which way it scrolls. */
    axis: { type: String as PropType<ScrollAxis>, default: "y" },
    /**
     * Remembers where its reader was under this name, until the page is left: an area that comes
     * back, or is given the name again, begins there. With another name, or none, it holds
     * something else, which begins at its top. `anchor` is used over it.
     */
    restoreKey: String,
    /**
     * Where it begins: with this item, this far from the top. Given another one later, it goes
     * there at once, unless that is the one `onAnchor` last told: the reader is there already.
     */
    anchor: { type: Object as PropType<ScrollPlace | null> },
    /** What a finger does that pulls it down from its top; `onPull` is called for it. */
    pull: { type: String as PropType<ScrollPull> },
    /**
     * Called when a pull was long enough, with what it asks for. For `refresh`, the sign at the
     * top stays until the promise this gives back is settled.
     */
    onPull: { type: Function as PropType<(pull: ScrollPull) => unknown> },
    /** How much is left to scroll, in pixels, as `onReachEnd` is called. */
    reachMargin: { type: Number, default: 1200 },
    /**
     * Keeps this item in view, by its key in a VirtualList or its `data-keep`. It stops as soon
     * as the reader scrolls, until `follow` is taken away and given again.
     */
    follow: { type: Object as PropType<ScrollFollow | null> },
    /** What it holds. A screen reader finds an area with a name as a region of the page. */
    label: String,
    /**
     * The room between its sides and what it holds: a step of the spacing scale for both, or two
     * for its start and its end (`[5, 2.5]`; as an attribute, `"5 2.5"`). The scroll bar stays at
     * the edge.
     */
    inset: { type: [Array, Number] as PropType<SpacingInset> },
    /**
     * With `axis="x"`, a lane: its children stand side by side, this far apart (a step of the
     * spacing scale), and the arrow keys go from one to the next.
     */
    gap: {
      type: Number as PropType<
        0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24
      >,
    },
    /**
     * The room over and under the items of a lane, a step of the spacing scale or two: for their
     * shadows and focus rings, which are cut at its edge.
     */
    insetBlock: { type: [Array, Number] as PropType<SpacingInset> },
    /**
     * How the items of a lane stand beside each other, each as tall as it is. Default: all as
     * tall as the tallest.
     */
    align: { type: String as PropType<"start" | "center" | "end"> },
    /**
     * With itemWidth, about how tall the items of a lane are, pixels or a CSS length: those out
     * of sight are then left undrawn and keep that room, so that a long lane costs what a short
     * one does and its height is steady.
     */
    itemHeight: { type: [Number, String] as PropType<string | number> },
    /**
     * How wide each item of a lane is: pixels, or a CSS length (`80cqi` is 80% of the area,
     * `min(80cqi, 18rem)` at most 18rem). Default: each as wide as it is.
     */
    itemWidth: { type: [Number, String] as PropType<string | number> },
    /**
     * Its height is that of what it holds, up to this: pixels, or a CSS length. Default: it fills
     * what it stands in.
     */
    maxHeight: { type: [Number, String] as PropType<string | number> },
    /** Whether what goes on past an edge fades out towards it. */
    fade: Boolean,
    /**
     * How far from the edge it begins to fade: a step of the spacing scale. Default: 1.5rem at
     * the top and the bottom; along the line a quarter of the area, 7rem at most.
     */
    fadeSize: {
      type: Number as PropType<
        0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24
      >,
    },
    /**
     * Whether it keeps the room of its scroll bar where nothing is left to scroll, so that what
     * it holds stays where it is as it becomes longer or shorter.
     */
    gutter: Boolean,
    /**
     * Where it comes to rest: `start` with an item at its start; `center` with one of its
     * children at a time, each as large as the view, and no scroll bar.
     */
    snap: { type: String as PropType<"start" | "center"> },
    /** Whether an area that scrolls along the line has a button at each end, for a mouse. */
    controls: Boolean,
  },
  emits: {
    anchor: (_place: ScrollPlace) => true,
    reachEnd: () => true,
    followChange: (_following: boolean) => true,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const viewport = ref<HTMLElement | null>(null);
    const content = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createScrollAreaController({
        axis: () => props.axis,
        label: () => props.label ?? (attrs["aria-label"] as string | undefined),
        labelledBy: () => attrs["aria-labelledby"] as string | undefined,
        restoreKey: () => props.restoreKey,
        anchor: () => props.anchor,
        onAnchor: (place: ScrollPlace) => emit("anchor", place),
        pull: () => props.pull,
        get onPull() {
          return props.onPull;
        },
        onReachEnd: () => emit("reachEnd"),
        reachMargin: () => props.reachMargin,
        lane: () =>
          props.axis === "x" && (props.gap !== undefined || props.itemWidth !== undefined),
        follow: () => props.follow,
        onFollowChange: (following: boolean) => emit("followChange", following),
      }),
    );
    ScrollAreaContext.provide(binding);
    whileOn(
      () => true,
      () => binding.read().observe(viewport.value, content.value),
    );
    useSync(
      () => binding.read().getRules(),
      () => binding.read().sync(),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        addStyle(
          {
            ...partProps(controller.getRootProps(), { style: attrs.style }),
            class: [
              "wui-scroll-area",
              !(props.axis === "x" || props.maxHeight !== undefined) && "wui-scroll-area--fill",
              props.maxHeight !== undefined && "wui-scroll-area--bounded",
              props.controls && props.axis === "x" && "wui-scroll-area--controls",
              props.axis === "x" &&
                (props.gap !== undefined || props.itemWidth !== undefined) &&
                "wui-scroll-area--lane",
              props.axis === "x" &&
                (props.gap !== undefined || props.itemWidth !== undefined) &&
                props.align !== undefined &&
                props.align !== undefined &&
                `wui-scroll-area--align-${props.align}`,
              props.axis === "x" &&
                (props.gap !== undefined || props.itemWidth !== undefined) &&
                props.itemHeight !== undefined &&
                props.itemWidth !== undefined &&
                "wui-scroll-area--sparing",
              props.fade && "wui-scroll-area--fade",
              props.gutter && "wui-scroll-area--gutter",
              props.snap !== undefined && `wui-scroll-area--snap-${props.snap}`,
              attrs.class,
            ],
          },
          {
            "--wui-scroll-area-inset": spacingInset(props.inset),
            "--wui-scroll-area-fade-size": spacingInset(props.fadeSize),
            "max-block-size": cssLength(props.maxHeight),
            "--wui-scroll-area-gap": spacingInset(props.gap),
            "--wui-scroll-area-item": cssLength(props.itemWidth),
            "--wui-scroll-area-item-height": cssLength(props.itemHeight),
            "--wui-scroll-area-inset-block": spacingInset(props.insetBlock),
          },
        ),
        [
          h(
            "div",
            {
              ...partProps(
                controller.getViewportProps(),
                without(attrs, ["class", "style", "aria-label", "aria-labelledby"]),
              ),
              ref: viewport,
              class: "wui-scroll-area__viewport",
            },
            h(
              "div",
              {
                ...partProps(controller.getContentProps()),
                ref: content,
                class: "wui-scroll-area__content",
              },
              slots.default?.(),
            ),
          ),
          props.controls && props.axis === "x"
            ? [
                h(
                  "button",
                  {
                    ...partProps(controller.getPreviousProps(), {
                      "aria-label": stringsOf(env, "scrollArea", scrollAreaStrings).previous,
                    }),
                    class: ["wui-scroll-area__control", "wui-scroll-area__control--previous"],
                  },
                  glyph("chevron-left"),
                ),
                h(
                  "button",
                  {
                    ...partProps(controller.getNextProps(), {
                      "aria-label": stringsOf(env, "scrollArea", scrollAreaStrings).next,
                    }),
                    class: ["wui-scroll-area__control", "wui-scroll-area__control--next"],
                  },
                  glyph("chevron-left"),
                ),
              ]
            : null,
          !(binding.state.value.refresh === "none")
            ? h(
                "div",
                { ...partProps(controller.getRefreshProps()), class: "wui-scroll-area__refresh" },
                h(Spinner, null),
              )
            : null,
        ],
      );
    };
  },
});
