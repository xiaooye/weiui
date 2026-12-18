// Generated from packages/core/src/blueprint/components/ai/prompt-suggestions.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 0a6dd9d231d5d8d2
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
import { createContext } from "../binding/context";
import { partProps, useListens } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { PromptInputContext } from "../PromptInput/PromptInput";

export const PromptSuggestionsContext =
  createContext<BindingOf<PromptSuggestionsController>>("PromptSuggestions");

/** A named group; by default a PromptSuggestion for each item. */
export const PromptSuggestions = defineComponent({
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
    const env = useWeiUI();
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
        strings: () => env.strings("ai"),
        locale: () => env.locale(),
        announcer: env.announcer(),
        reducedMotion: () => env.reducedMotion(),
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
export const PromptSuggestion = defineComponent({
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
        { ...partProps(controller.getItemProps(props.index), attrs), class: [attrs.class] },
        slots.default?.() ?? controller.getItem(props.index)?.label,
      );
    };
  },
});
