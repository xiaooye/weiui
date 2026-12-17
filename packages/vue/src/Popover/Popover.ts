import { createPopoverController, type PopoverController } from "@weiui/core";
import { defineComponent, h, ref, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { trapFocus, useFocusMoves, useOutsidePress } from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { type CoreBinding, useCoreController } from "../binding/use-core-controller";

const PopoverContext = createContext<CoreBinding<PopoverController>>("Popover");

export const Popover = defineComponent({
  name: "WuiPopover",
  inheritAttrs: false,
  props: {
    /** Whether it is open (`v-model:open`), when the owner holds it. */
    open: { type: Boolean, default: undefined },
    /** Open at first, when the popover holds its own state. */
    defaultOpen: Boolean,
    /** Modal: focus stays in the content while it is open. */
    modal: Boolean,
    /** The popover's ID; its parts' IDs are derived from it. Generated when absent. */
    id: String,
  },
  emits: { "update:open": (_open: boolean) => true },
  slots: Object as SlotsType<{
    default?: (state: { open: boolean; close: () => void }) => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    const binding = useCoreController(() =>
      createPopoverController({
        id: props.id ?? generatedId,
        defaultOpen: props.defaultOpen,
        open: () => props.open,
        onOpenChange: (open) => emit("update:open", open),
        modal: () => props.modal,
        // The content is rendered only while open.
        closedContent: "unmounted",
      }),
    );
    PopoverContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-popover", attrs.class] },
        slots.default?.({ open: controller.isOpen(), close: controller.close }),
      );
    };
  },
});

export const PopoverTrigger = defineComponent({
  name: "WuiPopoverTrigger",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read } = PopoverContext.use("PopoverTrigger");
    return () =>
      h(
        "button",
        {
          ...partProps(read().getTriggerProps(), { type: "button", ...attrs }),
          class: ["wui-popover__trigger", attrs.class],
        },
        slots.default?.(),
      );
  },
});

/** The popover's content, a dialog: name it with `aria-label` or `aria-labelledby`. */
export const PopoverContent = defineComponent({
  name: "WuiPopoverContent",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { controller, read } = PopoverContext.use("PopoverContent");
    const content = ref<HTMLElement | null>(null);
    const open = () => read().isOpen();
    // Core decides what a press outside does (one on the trigger is the trigger's own).
    useOutsidePress(() => [content.value], controller, open);
    // In the top layer, anchored below its trigger, where the browser can; measured otherwise.
    useFocusMoves({ open, content: () => content.value, layer: () => ({ anchored: true }) });
    const trap = (event: Event) => {
      if (controller.isModal()) trapFocus(event as KeyboardEvent, content.value);
    };
    return () =>
      open()
        ? h(
            "div",
            {
              ...partProps(read().getContentProps(), withListener(attrs, "onKeydown", trap)),
              ref: content,
              class: ["wui-popover__content", attrs.class],
            },
            slots.default?.(),
          )
        : null;
  },
});

export const PopoverClose = defineComponent({
  name: "WuiPopoverClose",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read } = PopoverContext.use("PopoverClose");
    return () => {
      // Content of its own names the button; an empty one is named "Close".
      const children = slots.default?.();
      const dom = read().getCloseProps({ label: children === undefined ? undefined : null });
      return h(
        "button",
        { ...partProps(dom, attrs), class: ["wui-popover__close", attrs.class] },
        children ?? "×",
      );
    };
  },
});
