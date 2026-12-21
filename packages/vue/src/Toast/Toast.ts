// Generated from packages/core/src/blueprint/components/toast.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated da30d1d7075a892d
import { createToastController, type ToastController, toastWords } from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, type VNode } from "vue";
import { useConfig, useReducedMotion } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed } from "../binding/diagnostics";
import { whileActive } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";
import { ToasterContext } from "../Toaster/Toaster";

export const ToastContext = /* @__PURE__ */ createContext<BindingOf<ToastController>>("Toast");

export const Toast = /* @__PURE__ */ defineComponent({
  name: "WuiToast",
  inheritAttrs: false,
  props: {
    /** How long it stays once shown, in milliseconds; 0 or less stays until dismissed. */
    duration: { type: Number, default: 0 },
    /** How it looks; a destructive or a warning toast is urgent, an alert. */
    variant: {
      type: String as PropType<"default" | "success" | "destructive" | "warning" | "loading">,
      default: "default",
    },
    /** Its title; the `title` slot can stand in for it. */
    title: String,
    /** Its description; the `description` slot can stand in for it. */
    description: String,
    /** The label of its action button, shown while given: `action` runs it. */
    actionLabel: String,
    /** Its place in the stack, oldest first. */
    index: { type: Number, default: 0 },
    /** How many toasts the stack holds. */
    total: { type: Number, default: 1 },
    /** Whether the stack is spread out. */
    expanded: Boolean,
  },
  emits: { dismiss: () => true, action: () => true },
  slots: Object as SlotsType<{ title?: () => VNode[]; description?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const toaster = ToasterContext.optional();
    const element = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createToastController({
        duration: () => props.duration,
        onDismiss: () => emit("dismiss"),
        urgent: () => props.variant === "destructive" || props.variant === "warning",
        reducedMotion: () => readReducedMotion(),
        locale: () => env().locale,
        strings: () => env().strings?.toast,
      }),
    );
    ToastContext.provide(binding);
    whileActive(
      () => true,
      () => {
        binding.controller.start();
        return () => binding.controller.stop();
      },
    );
    whileOn(
      () => !(props.variant === "destructive" || props.variant === "warning"),
      () => toaster?.read()?.announce(toastWords(element.value)),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(
            controller.getRootProps({
              index: props.index,
              total: props.total,
              expanded: props.expanded,
            }),
            attrs,
          ),
          ref: element,
          ...diagnosed({ timing: "Toast" }),
          class: [
            "wui-toast",
            props.variant !== undefined && `wui-toast--${props.variant}`,
            attrs.class,
          ],
        },
        [
          h("div", { ...partProps(controller.getContentProps()), class: "wui-toast__content" }, [
            h(
              "div",
              { ...partProps(controller.getTitleProps()), class: "wui-toast__title" },
              slots.title?.() ?? props.title,
            ),
            props.description !== undefined || slots.description !== undefined
              ? h(
                  "div",
                  {
                    ...partProps(controller.getDescriptionProps()),
                    class: "wui-toast__description",
                  },
                  slots.description?.() ?? props.description,
                )
              : null,
          ]),
          props.actionLabel !== undefined
            ? h(
                "button",
                {
                  ...partProps(controller.getActionProps(() => emit("action"))),
                  class: "wui-toast__action",
                },
                props.actionLabel,
              )
            : null,
          h("button", { ...partProps(controller.getCloseProps()), class: "wui-toast__close" }, "×"),
        ],
      );
    };
  },
});
