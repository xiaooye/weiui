// Generated from packages/core/src/blueprint/components/splitter.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated e5727ebb95f280ea
import {
  createSplitterController,
  measureElement,
  readDirection,
  type SplitterController,
  type SplitterOrientation,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { partProps } from "../binding/part-props";
import { asChild, createItemIndex } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const SplitterContext = createContext<BindingOf<SplitterController>>("Splitter");

/** What each SplitterPanel declares, as Splitter hands it to Core. */
interface SplitterPanelFields {
  readonly minSize: number;
  readonly maxSize: number;
  readonly defaultSize: number | undefined;
  readonly collapsible: boolean;
  readonly collapsedSize: number;
  readonly label: string | undefined;
}

/** An item's place among Splitter's items, and the props they declare. */
const SplitterItems = createItemIndex("Splitter");

export const Splitter = defineComponent({
  name: "WuiSplitter",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** `"horizontal"` sets the panels side by side; `"vertical"`, one above the other. */
    orientation: { type: String as PropType<SplitterOrientation>, default: "horizontal" },
    /**
     * The owner's sizes, while it holds one: shown as given, and changes are only reported.
     * `v-model:sizes`.
     */
    sizes: { type: Array as PropType<readonly number[]> },
    /**
     * The sizes at first, in percent, one per panel. Without them, or when the number of panels
     * changes, each panel takes its `defaultSize` and the rest share what is left evenly.
     */
    defaultSizes: { type: Array as PropType<readonly number[]> },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  emits: { "update:sizes": (_value: readonly number[]) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    let splitterPanelFields: SplitterPanelFields[] = [];
    const binding = bindController(() =>
      createSplitterController({
        id: props.id ?? generatedId,
        panels: () => splitterPanelFields,
        orientation: () => props.orientation,
        sizes: () => props.sizes,
        defaultSizes: () => props.defaultSizes,
        onSizesChange: (value) => emit("update:sizes", [...value]),
        measure: measureElement,
        direction: readDirection,
      }),
    );
    SplitterContext.provide(binding);
    return () => {
      const controller = binding.read();
      const { nodes, fields } = SplitterItems.number<SplitterPanelFields>(
        slots.default?.(),
        [SplitterPanel],
        ["minSize", "maxSize", "defaultSize", "collapsible", "collapsedSize", "label"],
      );
      splitterPanelFields = fields;
      return props.asChild
        ? asChild(nodes, {
            ...partProps(controller.getRootProps(), attrs),
            class: [
              "wui-splitter",
              props.orientation === "vertical" && "wui-splitter--vertical",
              attrs.class,
            ],
          })
        : h(
            "div",
            {
              ...partProps(controller.getRootProps(), attrs),
              class: [
                "wui-splitter",
                props.orientation === "vertical" && "wui-splitter--vertical",
                attrs.class,
              ],
            },
            nodes,
          );
    };
  },
});

/**
 * A panel of the splitter, and the separator after it (unless it is the last), which resizes it.
 */
export const SplitterPanel = defineComponent({
  name: "WuiSplitterPanel",
  inheritAttrs: false,
  props: {
    /** Its smallest size, in percent. */
    minSize: { type: Number, default: 10 },
    /** Its largest size, in percent. */
    maxSize: { type: Number, default: 90 },
    /** Its size at first, in percent; without one, it shares what the others leave. */
    defaultSize: Number,
    /** Enter or a double click on a separator beside it collapses it, and again restores it. */
    collapsible: Boolean,
    /** Its size collapsed, in percent. */
    collapsedSize: { type: Number, default: 0 },
    /**
     * Its name, which the separator after it takes; without one, the separator is named by the
     * panel's content.
     */
    label: String,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = SplitterContext.use("SplitterPanel");
    const index = SplitterItems.use("SplitterPanel");
    const panel = ref<HTMLElement | null>(null);
    return () => {
      const controller = root.read();
      return [
        h(
          "div",
          {
            ...partProps(controller.getPanelProps(index()), attrs),
            ref: panel,
            class: ["wui-splitter__panel", attrs.class],
          },
          slots.default?.(),
        ),
        index() < controller.getSizes()?.length - 1
          ? h(
              "div",
              {
                ...partProps(controller.getHandleProps(index()), { style: attrs.style }),
                class: ["wui-splitter__handle", attrs.class],
              },
              h("div", { class: "wui-splitter__handle-dot" }),
            )
          : null,
      ];
    };
  },
});
