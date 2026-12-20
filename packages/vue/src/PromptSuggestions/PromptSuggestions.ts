// Generated from packages/core/src/blueprint/components/ai/prompt-suggestions.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated b8d8f25f0188de1b
import type { CollectionItem } from "@weiui/core";
import {
  createPromptSuggestionsController,
  type PromptSuggestionAction,
  type PromptSuggestionsController,
} from "@weiui/core/ai";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed } from "../binding/diagnostics";
import { partProps, useListens } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { PromptInputContext } from "../PromptInput/PromptInput";

export const PromptSuggestionsContext =
  /* @__PURE__ */ createContext<BindingOf<PromptSuggestionsController>>("PromptSuggestions");

/** A named group; by default a PromptSuggestion for each item. */
export const PromptSuggestions = /* @__PURE__ */ defineComponent({
  name: "WuiPromptSuggestions",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    items: { type: Array as PropType<readonly CollectionItem[]>, required: true },
    action: { type: String as PropType<PromptSuggestionAction>, default: "fill" },
    /** The group's accessible name. */
    label: String,
  },
  emits: { select: (_item: CollectionItem, _action: PromptSuggestionAction) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    const promptInput = PromptInputContext.optional();
    const binding = bindController(() =>
      createPromptSuggestionsController({
        id: props.id ?? generatedId,
        items: () => props.items,
        action: () => props.action,
        label: () => props.label,
        onSelect: listens("select")
          ? (item: CollectionItem, action: PromptSuggestionAction) => emit("select", item, action)
          : undefined,
        prompt: () => promptInput?.read(),
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    PromptSuggestionsContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: [attrs.class] },
        slots.default?.() ??
          controller
            .getItems()
            .map((entry, at) =>
              h(Fragment, { key: entry?.value }, [h(PromptSuggestion, { index: at })]),
            ),
      );
    };
  },
});

/** One suggestion's button; its label by default. */
export const PromptSuggestion = /* @__PURE__ */ defineComponent({
  name: "WuiPromptSuggestion",
  inheritAttrs: false,
  props: {
    /** Its place among the items. */
    index: { type: Number, required: true },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = PromptSuggestionsContext.use("PromptSuggestion");
    return () => {
      const controller = root.read();
      return h(
        "button",
        {
          ...partProps(controller.getItemProps(props.index), attrs),
          ...diagnosed({ name: "PromptSuggestion", visible: "PromptSuggestion" }),
          class: [attrs.class],
        },
        slots.default?.() ?? controller.getItem(props.index)?.label,
      );
    };
  },
});
