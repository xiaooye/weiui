// Generated from packages/core/src/blueprint/components/shelf.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 9518bbd0f89e63c7
import {
  createShelfController,
  readDirection,
  type ShelfController,
  type ShelfSection,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { createContext } from "../binding/context";
import { glyph } from "../binding/glyphs";
import { useSync } from "../binding/page";
import { partProps } from "../binding/part-props";
import { SlotContent } from "../binding/slots";
import { type BindingOf, bindController, type WithMethods } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";
import { ScrollAreaContext } from "../ScrollArea/ScrollArea";

export const ShelfContext = /* @__PURE__ */ createContext<BindingOf<ShelfController>>("Shelf");

const ShelfComponent = /* @__PURE__ */ defineComponent({
  name: "WuiShelf",
  inheritAttrs: false,
  props: {
    sections: { type: Array as PropType<readonly ShelfSection[]>, required: true },
    /**
     * The owner's folds, while it holds one: shown as given, and changes are only reported.
     * `v-model:folds`.
     */
    folds: { type: Object as PropType<Readonly<Record<string, boolean>>> },
    /** What is folded (`true`) or opened at first, by the section's ID. */
    defaultFolds: { type: Object as PropType<Readonly<Record<string, boolean>>> },
    /** The least an entry is wide, in pixels: there are as many side by side as fit. */
    minItemWidth: { type: Number, default: 150 },
    /** The most side by side. */
    maxLanes: Number,
    /** How many side by side, whatever the width. */
    lanes: Number,
    /** The room between two entries, in pixels. */
    gap: { type: Number, default: 16 },
    /** How tall an entry is at a width, until one has been on the page. */
    estimateSize: { type: Function as PropType<(width: number) => number> },
    overscan: Number,
    /**
     * The entry the reader is at, by its ID: its section is open, and the shelf opens with it in
     * the middle of the view.
     */
    current: String,
    label: String,
    /** The level of the sections' headings in the page's outline. */
    headingLevel: { type: Number as PropType<2 | 3 | 4 | 5 | 6>, default: 2 },
  },
  emits: {
    "update:folds": (_value: Readonly<Record<string, boolean>>) => true,
    reachEnd: () => true,
  },
  slots: Object as SlotsType<{ default?: (scope: { id: string }) => VNode[] }>,
  setup(props, { attrs, emit, slots, expose }) {
    const scrollArea = ScrollAreaContext.optional();
    const element = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createShelfController({
        sections: () => props.sections,
        folds: () => props.folds,
        defaultFolds: props.defaultFolds,
        onFoldsChange: (value) => emit("update:folds", value),
        minItemWidth: () => props.minItemWidth,
        maxLanes: () => props.maxLanes,
        lanes: () => props.lanes,
        gap: () => props.gap,
        get estimateSize() {
          return props.estimateSize;
        },
        overscan: () => props.overscan,
        current: () => props.current,
        label: () => props.label,
        onReachEnd: () => emit("reachEnd"),
        area: () => scrollArea?.read(),
        direction: readDirection,
      }),
    );
    ShelfContext.provide(binding);
    whileOn(
      () => true,
      () => binding.read().observe(element.value),
    );
    useSync(
      () => binding.read().getRevision(),
      () => binding.read().rendered(),
    );
    expose({ scrollToKey: binding.controller.scrollToKey });
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          ref: element,
          class: ["wui-virtual-list", attrs.class],
        },
        controller.getRows().map((row) =>
          h(Fragment, { key: row?.key }, [
            h(
              "div",
              { ...partProps(controller.getItemProps(row)), class: "wui-virtual-list__item" },
              h("div", { ...partProps(controller.getRowProps()), class: "wui-virtual-list__row" }, [
                row?.id !== undefined
                  ? h(SlotContent, { render: slots.default, id: controller.getId(row) })
                  : h(`h${props.headingLevel}`, { class: "wui-shelf__heading" }, [
                      row?.section?.collapsible
                        ? h(
                            "button",
                            {
                              ...partProps(controller.getTriggerProps(row?.section)),
                              class: "wui-shelf__trigger",
                            },
                            [
                              row?.section?.title,
                              " ",
                              h(
                                "span",
                                { class: "wui-shelf__count" },
                                controller.getCount(row?.section),
                              ),
                              h(
                                "span",
                                { "aria-hidden": "true", class: "wui-shelf__icon" },
                                glyph("chevron-down"),
                              ),
                            ],
                          )
                        : [
                            row?.section?.title,
                            " ",
                            h(
                              "span",
                              { class: "wui-shelf__count" },
                              controller.getCount(row?.section),
                            ),
                          ],
                    ]),
              ]),
            ),
          ]),
        ),
      );
    };
  },
});

/**
 * Covers in as many columns as fit, in sections that fold: hundreds or thousands of them, of
 * which only those near the view are on the page. It stands in a ScrollArea.
 */
export const Shelf = ShelfComponent as unknown as WithMethods<
  typeof ShelfComponent,
  Pick<ShelfController, "scrollToKey">
>;
