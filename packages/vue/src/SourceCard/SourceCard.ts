// Generated from packages/core/src/blueprint/components/ai/source-card.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated bfa77575dc31b076
import {
  createSourceCardController,
  type SourceCardController,
  type SourcePart,
} from "@weiui/core/ai";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { partProps, useListens } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const SourceCardContext =
  /* @__PURE__ */ createContext<BindingOf<SourceCardController>>("SourceCard");

export const SourceCard = /* @__PURE__ */ defineComponent({
  name: "WuiSourceCard",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    source: { type: Object as PropType<SourcePart>, required: true },
    linkTarget: { type: String as PropType<"_blank" | "_self">, default: "_blank" },
    allowedProtocols: { type: Array as PropType<readonly string[]> },
  },
  emits: { open: () => true },
  slots: Object as SlotsType<{ icon?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    const root = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createSourceCardController({
        id: props.id ?? generatedId,
        source: () => props.source,
        onOpen: listens("open") ? () => emit("open") : undefined,
        linkTarget: props.linkTarget,
        allowedProtocols: props.allowedProtocols,
        strings: () => env().strings?.ai,
        locale: () => env().locale,
        announcer: env().announcer,
        reducedMotion: () => readReducedMotion(),
      }),
    );
    SourceCardContext.provide(binding);
    return () => {
      const controller = binding.read();
      return controller.getElement() === "a"
        ? h(
            "a",
            { ...partProps(controller.getRootProps(), attrs), ref: root, class: [attrs.class] },
            [
              h("span", { ...partProps(controller.getIconProps()) }, slots.icon?.()),
              h("span", { ...partProps(controller.getTitleProps()) }, controller.getTitle()),
              h("span", { ...partProps(controller.getKindProps()) }, controller.getKindText()),
              !controller.getHostProps()?.attributes?.hidden
                ? h("span", { ...partProps(controller.getHostProps()) }, controller.getHost())
                : null,
              !controller.getNewTabProps()?.attributes?.hidden
                ? h(
                    "span",
                    { ...partProps(controller.getNewTabProps()) },
                    controller.getNewTabText(),
                  )
                : null,
            ],
          )
        : [
            controller.getElement() === "button"
              ? h(
                  "button",
                  {
                    ...partProps(controller.getRootProps(), attrs),
                    ref: root,
                    class: [attrs.class],
                  },
                  [
                    h("span", { ...partProps(controller.getIconProps()) }, slots.icon?.()),
                    h("span", { ...partProps(controller.getTitleProps()) }, controller.getTitle()),
                    h(
                      "span",
                      { ...partProps(controller.getKindProps()) },
                      controller.getKindText(),
                    ),
                    !controller.getHostProps()?.attributes?.hidden
                      ? h("span", { ...partProps(controller.getHostProps()) }, controller.getHost())
                      : null,
                    !controller.getNewTabProps()?.attributes?.hidden
                      ? h(
                          "span",
                          { ...partProps(controller.getNewTabProps()) },
                          controller.getNewTabText(),
                        )
                      : null,
                  ],
                )
              : h(
                  "div",
                  {
                    ...partProps(controller.getRootProps(), attrs),
                    ref: root,
                    class: [attrs.class],
                  },
                  [
                    h("span", { ...partProps(controller.getIconProps()) }, slots.icon?.()),
                    h("span", { ...partProps(controller.getTitleProps()) }, controller.getTitle()),
                    h(
                      "span",
                      { ...partProps(controller.getKindProps()) },
                      controller.getKindText(),
                    ),
                    !controller.getHostProps()?.attributes?.hidden
                      ? h("span", { ...partProps(controller.getHostProps()) }, controller.getHost())
                      : null,
                    !controller.getNewTabProps()?.attributes?.hidden
                      ? h(
                          "span",
                          { ...partProps(controller.getNewTabProps()) },
                          controller.getNewTabText(),
                        )
                      : null,
                  ],
                ),
          ];
    };
  },
});
