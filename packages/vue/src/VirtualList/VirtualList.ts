// Generated from packages/core/src/blueprint/components/virtual-list.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 9b08c3b7d27fd641
import {
  createVirtualListController,
  holdOrder,
  lastMove,
  listStrings,
  type RowKey,
  readDirection,
  type VirtualItem,
  type VirtualListController,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { useSync } from "../binding/page";
import { partProps, useListens, without } from "../binding/part-props";
import { SlotContent } from "../binding/slots";
import { type BindingOf, bindController, type WithMethods } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";
import { ScrollAreaContext } from "../ScrollArea/ScrollArea";

export const VirtualListContext =
  /* @__PURE__ */ createContext<BindingOf<VirtualListController>>("VirtualList");

const VirtualListComponent = /* @__PURE__ */ defineComponent({
  name: "WuiVirtualList",
  inheritAttrs: false,
  props: {
    /** How many rows there are. */
    count: { type: Number, required: true },
    /**
     * What tells the row at an index from every other, wherever it stands: its ID. Rows that come
     * in before the others are then known as new.
     */
    getKey: { type: Function as PropType<(index: number) => RowKey> },
    /**
     * How tall a row is, in pixels, until it has been on the page: a guess for all, or a function
     * of its index and the width of its lane. The nearer, the steadier the scroll bar.
     */
    estimateSize: {
      type: [Function, Number] as PropType<number | ((index: number, laneWidth: number) => number)>,
      default: 48,
    },
    /** How many lanes the rows stand in. Without it, as many as `minLaneWidth` lets in, or one. */
    lanes: Number,
    /** The least a lane is wide, in pixels: there are as many as fit. */
    minLaneWidth: Number,
    /** The most lanes `minLaneWidth` makes. */
    maxLanes: Number,
    /** The room between two lanes, in pixels. */
    gap: { type: Number, default: 0 },
    /** The room between two rows, in pixels. */
    rowGap: Number,
    /**
     * Whether the row at an index is a heading: it takes all lanes, the rows after it start
     * level, and it stays at the top of the view for as long as they show.
     */
    isHeading: { type: Function as PropType<(index: number) => boolean> },
    /**
     * Whether the row at an index takes all lanes, a large first card in a wall: the rows after
     * it start level. Unlike a heading it goes with the others.
     */
    isWide: { type: Function as PropType<(index: number) => boolean> },
    /** How many screens of rows are on the page above the view, and below it. */
    overscan: { type: Number, default: 1 },
    /** What the rows are, for a screen reader. */
    label: String,
  },
  emits: { reachEnd: () => true, reorder: (_detail: ReturnType<typeof lastMove>) => true },
  slots: Object as SlotsType<{
    default?: (scope: {
      index: NonNullable<
        NonNullable<readonly VirtualItem[]> extends readonly (infer Each)[] ? Each : unknown
      > extends infer Each
        ? Each extends unknown
          ? "index" extends keyof Each
            ? Each["index"]
            : undefined
          : never
        : never;
    }) => VNode[];
  }>,
  setup(props, { attrs, emit, slots, expose }) {
    const listens = useListens();
    const env = useConfig();
    const scrollArea = ScrollAreaContext.optional();
    const element = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createVirtualListController({
        count: () => props.count,
        get getKey() {
          return props.getKey;
        },
        get estimateSize() {
          return props.estimateSize;
        },
        lanes: () => props.lanes,
        minLaneWidth: () => props.minLaneWidth,
        maxLanes: () => props.maxLanes,
        gap: () => props.gap,
        rowGap: () => props.rowGap,
        get isHeading() {
          return props.isHeading;
        },
        get isWide() {
          return props.isWide;
        },
        overscan: () => props.overscan,
        label: () => props.label ?? (attrs["aria-label"] as string | undefined),
        area: () => scrollArea?.read(),
        direction: readDirection,
        onReachEnd: () => emit("reachEnd"),
      }),
    );
    VirtualListContext.provide(binding);
    whileOn(
      () => true,
      () => binding.read().observe(element.value),
    );
    useSync(
      () => binding.read().getRevision(),
      () => binding.read().rendered(),
    );
    whileOn(
      () => listens("reorder"),
      () =>
        holdOrder(
          element.value,
          () => emit("reorder", lastMove(element.value)),
          stringsOf(env, "list", listStrings).moved,
        ),
    );
    expose({ scrollToKey: binding.controller.scrollToKey });
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), without(attrs, ["aria-label"])),
          ref: element,
          class: ["wui-virtual-list", attrs.class],
        },
        controller
          .getItems()
          .map((row) =>
            h(Fragment, { key: row?.key }, [
              h(
                "div",
                { ...partProps(controller.getItemProps(row)), class: "wui-virtual-list__item" },
                h(
                  "div",
                  { ...partProps(controller.getRowProps()), class: "wui-virtual-list__row" },
                  h(SlotContent, { render: slots.default, index: row?.index }),
                ),
              ),
            ]),
          ),
      );
    };
  },
});

/**
 * A list of hundreds or thousands of rows, of which only those near the view are on the page. It
 * stands in a ScrollArea. Listened to, `reorder` lets a row be dragged by the `handle` of its
 * ListItem.
 */
export const VirtualList = VirtualListComponent as unknown as WithMethods<
  typeof VirtualListComponent,
  Pick<VirtualListController, "scrollToKey">
>;
