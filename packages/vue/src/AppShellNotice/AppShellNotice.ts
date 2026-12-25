// Generated from packages/core/src/blueprint/components/app-shell-notice.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated b7e0f7f683c3fd84
import { type AppShellNoticeController, createAppShellNoticeController } from "@weiui/core";
import { defineComponent, h, onMounted, onUpdated, type PropType, ref, Teleport } from "vue";
import { AppShellContext } from "../AppShell/AppShell";
import { createContext } from "../binding/context";
import { useSync, useToastPlace } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const AppShellNoticeContext =
  /* @__PURE__ */ createContext<BindingOf<AppShellNoticeController>>("AppShellNotice");

/**
 * One line at the edge of the dock, in the middle of the content, or of the pane open over it.
 * Keep it on the page, closed, and open it with its words: it keeps no time of its own.
 */
export const AppShellNotice = /* @__PURE__ */ defineComponent({
  name: "WuiAppShellNotice",
  inheritAttrs: false,
  props: {
    /** Whether it says something. */
    open: Boolean,
    /** What it says. */
    label: String,
    /** What can be done about it, as a button after the words: "Undo". */
    action: String,
    /** Has a screen reader say it at once, over what it is reading: something was not saved. */
    urgent: Boolean,
    /**
     * What floats over the page at that edge, such as a small window that goes on playing: the
     * line stands above one it would cover.
     */
    above: { type: Array as PropType<readonly Element[]> },
  },
  emits: { action: () => true, hold: (_held: boolean) => true },
  setup(props, { attrs, emit }) {
    const appShell = AppShellContext.optional();
    const element = ref<HTMLElement | null>(null);
    const words = ref<HTMLElement | null>(null);
    const binding = bindController(
      () =>
        createAppShellNoticeController({
          open: () => props.open,
          label: () => props.label,
          action: () => props.action,
          urgent: () => props.urgent,
          above: () => props.above,
          onAction: () => emit("action"),
          onHold: (held: boolean) => emit("hold", held),
        }),
      (controller) => controller.release(),
    );
    AppShellNoticeContext.provide(binding);
    useSync(
      () => [props.open, props.label, props.action, props.urgent, props.above],
      () => binding.read().update(element.value, words.value, appShell?.read()),
    );
    onMounted(() => {
      binding.read().update(element.value, words.value, appShell?.read());
    });
    onUpdated(() => {
      binding.read().update(element.value, words.value, appShell?.read());
    });
    const place = useToastPlace();
    return () => {
      const controller = binding.read();
      const shown = h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          ref: element,
          class: ["wui-app-shell-notice", attrs.class],
        },
        h("div", { ...partProps(controller.getBodyProps()), class: "wui-app-shell-notice__body" }, [
          h("span", { ...partProps(controller.getWordsProps()), ref: words }),
          controller.getAction() !== undefined
            ? h(
                "button",
                {
                  ...partProps(controller.getActionProps()),
                  class: "wui-app-shell-notice__action",
                },
                controller.getAction(),
              )
            : null,
        ]),
      );
      return place.value ? h(Teleport, { to: place.value }, [shown]) : shown;
    };
  },
});
