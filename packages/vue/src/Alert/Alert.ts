// Generated from packages/core/src/blueprint/components/alert.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 179a03083def662b
import { type AlertController, type AlertVariant, createAlertController } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { glyph } from "../binding/glyphs";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const AlertContext = /* @__PURE__ */ createContext<BindingOf<AlertController>>("Alert");

export const Alert = /* @__PURE__ */ defineComponent({
  name: "WuiAlert",
  inheritAttrs: false,
  props: {
    /**
     * How severe the message is: its intent, as `color` names it on every component. Shown as the
     * root's `data-variant`.
     */
    color: { type: String as PropType<AlertVariant>, default: "info" },
    /** Whether it has a dismiss button. */
    dismissible: Boolean,
  },
  emits: { dismiss: () => true },
  slots: Object as SlotsType<{
    icon?: () => VNode[];
    default?: () => VNode[];
    action?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const binding = bindController(() =>
      createAlertController({
        color: () => props.color,
        onDismiss: () => emit("dismiss"),
        strings: () => env().strings?.alert,
      }),
    );
    AlertContext.provide(binding);
    return () => {
      const controller = binding.read();
      if (controller.isDismissed()) return null;
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          class: [
            "wui-alert",
            props.color !== undefined && `wui-alert--${props.color}`,
            attrs.class,
          ],
        },
        [
          h(
            "span",
            { ...partProps(controller.getIconProps()), class: "wui-alert__icon" },
            slots.icon?.() ??
              (props.color === "success"
                ? "✓"
                : props.color === "warning"
                  ? "⚠"
                  : props.color === "destructive"
                    ? "✕"
                    : "ℹ"),
          ),
          h(
            "div",
            { ...partProps(controller.getBodyProps()), class: "wui-alert__body" },
            slots.default?.(),
          ),
          slots.action !== undefined
            ? h(
                "div",
                { ...partProps(controller.getActionProps()), class: "wui-alert__action" },
                slots.action?.(),
              )
            : null,
          props.dismissible
            ? h(
                "button",
                { ...partProps(controller.getCloseProps()), class: "wui-alert__close" },
                glyph("close"),
              )
            : null,
        ],
      );
    };
  },
});

/** Its title. */
export const AlertTitle = /* @__PURE__ */ defineComponent({
  name: "WuiAlertTitle",
  inheritAttrs: false,
  props: {
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("h5", ownProps, slots.default?.()))({
        ...attrs,
        class: ["wui-alert__title", attrs.class],
      });
    };
  },
});

/** What it says. */
export const AlertDescription = /* @__PURE__ */ defineComponent({
  name: "WuiAlertDescription",
  inheritAttrs: false,
  props: {
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      return ((ownProps) =>
        props.asChild ? asChild(slots.default?.(), ownProps) : h("p", ownProps, slots.default?.()))(
        { ...attrs, class: ["wui-alert__description", attrs.class] },
      );
    };
  },
});
