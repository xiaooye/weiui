import { createTooltipController, type TooltipController } from "@weiui/core";
import { defineComponent, h, ref, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { useOverlayLayer, whileActive } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type CoreBinding, useCoreController } from "../binding/use-core-controller";

const TooltipContext = createContext<CoreBinding<TooltipController>>("Tooltip");

export const Tooltip = defineComponent({
  name: "WuiTooltip",
  inheritAttrs: false,
  props: {
    /** Milliseconds between hover or focus and the opening. */
    openDelay: { type: Number, default: 0 },
    /** Milliseconds between leave or blur and the closing. */
    closeDelay: { type: Number, default: 0 },
    /** The tooltip's ID; its parts' IDs are derived from it. Generated when absent. */
    id: String,
  },
  slots: Object as SlotsType<{ default?: (state: { open: boolean }) => VNode[] }>,
  setup(props, { attrs, slots }) {
    const generatedId = useId();
    const binding = useCoreController(
      () =>
        createTooltipController({
          id: props.id ?? generatedId,
          openDelay: () => props.openDelay,
          closeDelay: () => props.closeDelay,
        }),
      // A delay still running as the tooltip goes would open or close nothing anyone sees.
      (controller) => controller.cancelPending(),
    );
    const { controller, read } = binding;
    // While it shows, Escape anywhere on the page hides it.
    whileActive(
      () => read().isOpen(),
      () => {
        const pressed = (event: KeyboardEvent) => controller.documentKeyDown(event);
        window.addEventListener("keydown", pressed);
        return () => window.removeEventListener("keydown", pressed);
      },
    );
    TooltipContext.provide(binding);
    return () =>
      h(
        "span",
        { ...partProps(read().getRootProps(), attrs), class: ["wui-tooltip", attrs.class] },
        slots.default?.({ open: read().isOpen() }),
      );
  },
});

/** The button the tooltip describes. */
export const TooltipTrigger = defineComponent({
  name: "WuiTooltipTrigger",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read } = TooltipContext.use("TooltipTrigger");
    return () => {
      // The consumer's own describing IDs are kept: Core adds the tooltip's while it shows.
      const { "aria-describedby": describedBy, ...own } = attrs;
      const dom = read().getTriggerProps({ describedBy: describedBy as string | undefined });
      return h(
        "button",
        {
          ...partProps(dom, { type: "button", ...own }),
          class: ["wui-tooltip__trigger", attrs.class],
        },
        slots.default?.(),
      );
    };
  },
});

export const TooltipContent = defineComponent({
  name: "WuiTooltipContent",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read } = TooltipContext.use("TooltipContent");
    const content = ref<HTMLElement | null>(null);
    // In the top layer, anchored above its trigger, where the browser can; measured otherwise.
    useOverlayLayer(
      () => read().isOpen(),
      () => content.value,
      () => ({ anchored: true, side: "top", align: "center" }),
    );
    return () =>
      h(
        "span",
        {
          ...partProps(read().getContentProps(), attrs),
          ref: content,
          class: ["wui-tooltip__content", attrs.class],
        },
        slots.default?.(),
      );
  },
});
