// Generated from packages/core/src/blueprint/components/ai/prompt-trigger.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 21b6019c5b0f29c4
import {
  type CaretMeasure,
  type PromptTriggerItem as CorePromptTriggerItem,
  createPromptTriggerController,
  type PromptTriggerController,
  type PromptTriggerDefinition,
} from "@weiui/core/ai";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { useSync } from "../binding/page";
import { partProps, useListens } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const PromptTriggerContext =
  /* @__PURE__ */ createContext<BindingOf<PromptTriggerController>>("PromptTrigger");

/**
 * Place it around a PromptInput, with a PromptTriggerPopup inside the prompt. It renders no
 * element of its own. `onSelect` may answer `false` to write nothing (a command that runs at
 * once).
 */
export const PromptTrigger = /* @__PURE__ */ defineComponent({
  name: "WuiPromptTrigger",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    triggers: { type: Array as PropType<readonly PromptTriggerDefinition[]>, required: true },
    /** An item was chosen. `false` skips the insertion: a command that runs at once. */
    onSelect: {
      type: Function as PropType<(kind: string, item: CorePromptTriggerItem) => unknown>,
    },
    /** The arrow keys wrap around the list. */
    loop: { type: Boolean, default: true },
    /** Where the caret is drawn, for `placeAt`. */
    measureCaret: { type: Function as PropType<CaretMeasure> },
  },
  emits: { queryChange: (_kind: string, _query: string) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    const binding = bindController(() =>
      createPromptTriggerController({
        id: props.id ?? generatedId,
        triggers: () => props.triggers,
        onQueryChange: listens("queryChange")
          ? (kind: string, query: string) => emit("queryChange", kind, query)
          : undefined,
        get onSelect() {
          return props.onSelect;
        },
        loop: () => props.loop,
        closedContent: "unmounted",
        get measureCaret() {
          return props.measureCaret;
        },
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    PromptTriggerContext.provide(binding);
    useSync(
      () => props.triggers,
      () => binding.read().syncResults(),
    );
    return () => {
      binding.read();
      return slots.default?.();
    };
  },
});

/**
 * The popup at the caret: the listbox, named by the trigger's `label`, and its status ("No
 * matches", "Loading") outside it. Rendered only while open. Its content replaces the listbox and
 * the status: a PromptTriggerItem for each of the shown items. The `item` slot (`{ item, index
 * }`) replaces only each item's content.
 */
export const PromptTriggerPopup = /* @__PURE__ */ defineComponent({
  name: "WuiPromptTriggerPopup",
  inheritAttrs: false,
  slots: Object as SlotsType<{
    default?: () => VNode[];
    item?: (scope: {
      item: NonNullable<readonly CorePromptTriggerItem[]> extends readonly (infer Each)[]
        ? Each
        : unknown;
      index: number;
    }) => VNode[];
  }>,
  setup(_props, { attrs, slots }) {
    const root = PromptTriggerContext.use("PromptTriggerPopup");
    const popup = ref<HTMLElement | null>(null);
    useSync(
      () => [root.state.value.kind, root.state.value.query, root.state.value.start],
      () => root.read().placeAt(popup.value),
    );
    return () => {
      const controller = root.read();
      if (!root.state.value.open) return null;
      return h(
        "div",
        { ...partProps(controller.getPopupProps(), attrs), ref: popup, class: [attrs.class] },
        slots.default?.() ?? [
          h(
            "div",
            { ...partProps(controller.getListboxProps()) },
            controller
              .getItems()
              .map((entry, at) =>
                h(Fragment, { key: entry?.value }, [
                  slots.item !== undefined
                    ? h(PromptTriggerItem, { index: at }, () =>
                        slots.item?.({ item: entry, index: at }),
                      )
                    : h(PromptTriggerItem, { index: at }),
                ]),
              ),
          ),
          h(PromptTriggerEmpty, null),
        ],
      );
    };
  },
});

/**
 * One option. A press chooses it and leaves focus in the textarea; hovering highlights it. By
 * default its label, then its description.
 */
export const PromptTriggerItem = /* @__PURE__ */ defineComponent({
  name: "WuiPromptTriggerItem",
  inheritAttrs: false,
  props: {
    /** Its place among the items shown. */
    index: { type: Number, required: true },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = PromptTriggerContext.use("PromptTriggerItem");
    return () => {
      const controller = root.read();
      return h(
        "div",
        { ...partProps(controller.getItemProps(props.index), attrs), class: [attrs.class] },
        slots.default?.() ?? [
          h(
            "span",
            { ...partProps(controller.getItemLabelProps(props.index)) },
            controller.getItem(props.index)?.label,
          ),
          controller.getItem(props.index)?.description
            ? h(
                "span",
                { ...partProps(controller.getItemDescriptionProps(props.index)) },
                controller.getItem(props.index)?.description,
              )
            : null,
        ],
      );
    };
  },
});

/**
 * The list's status, outside the listbox: "No matches", "Loading"; hidden while there are items.
 */
export const PromptTriggerEmpty = /* @__PURE__ */ defineComponent({
  name: "WuiPromptTriggerEmpty",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = PromptTriggerContext.use("PromptTriggerEmpty");
    return () => {
      const controller = root.read();
      return h(
        "div",
        { ...partProps(controller.getStatusProps(), attrs), class: [attrs.class] },
        slots.default?.() ?? controller.getStatusText(),
      );
    };
  },
});
