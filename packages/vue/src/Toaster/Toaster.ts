// Generated from packages/core/src/blueprint/components/toaster.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 30f344b9ed5c6fbf
import {
  createToasterController,
  type ToasterController,
  type ToastPosition,
  toastStrings,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, Teleport } from "vue";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { useToastPlace } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { Toast } from "../Toast/Toast";

export const ToasterContext =
  /* @__PURE__ */ createContext<BindingOf<ToasterController>>("Toaster");

export const Toaster = /* @__PURE__ */ defineComponent({
  name: "WuiToaster",
  inheritAttrs: false,
  props: {
    position: { type: String as PropType<ToastPosition>, default: "bottom-right" },
  },
  setup(props, { attrs }) {
    const env = useConfig();
    const binding = bindController(() =>
      createToasterController({
        position: () => props.position,
        strings: () => stringsOf(env, "toast", toastStrings),
        locale: () => env().locale,
      }),
    );
    ToasterContext.provide(binding);
    const place = useToastPlace();
    return () => {
      const controller = binding.read();
      const shown = h(
        "div",
        {
          ...partProps(controller.getViewportProps(), attrs),
          class: [
            "wui-toaster",
            props.position !== undefined && `wui-toaster--${props.position}`,
            attrs.class,
          ],
        },
        [
          h(
            "div",
            { ...partProps(controller.getAnnouncerProps()), class: "wui-sr-only" },
            binding.state.value.announcement,
          ),
          controller.getToasts().map((toast) =>
            h(Fragment, { key: toast?.id }, [
              h(Toast, {
                title: toast?.title,
                description: toast?.description,
                variant: toast?.variant,
                duration: toast?.duration,
                actionLabel: toast?.action?.label,
                index: controller.getPlacement(toast?.id)?.index,
                total: controller.getPlacement(toast?.id)?.total,
                expanded: controller.getPlacement(toast?.id)?.expanded,
                onDismiss: controller.dismissalOf(toast?.id),
                onAction: toast?.action?.onClick,
              }),
            ]),
          ),
        ],
      );
      return place.value ? h(Teleport, { to: place.value }, [shown]) : shown;
    };
  },
});
