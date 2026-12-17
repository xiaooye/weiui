import { createDialogController, type DialogController } from "@weiui/core";
import { defineComponent, h, ref, type SlotsType, Teleport, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { trapFocus, useFocusMoves } from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { type CoreBinding, useCoreController } from "../binding/use-core-controller";

const DialogContext = createContext<CoreBinding<DialogController>>("Dialog");

export const Dialog = defineComponent({
  name: "WuiDialog",
  inheritAttrs: false,
  props: {
    /** Whether it is open (`v-model:open`), when the owner holds it. */
    open: { type: Boolean, default: undefined },
    /** Open at first, when the dialog holds its own state. */
    defaultOpen: Boolean,
    /** Modal: focus stays in the content, and it says so (`aria-modal`). */
    modal: { type: Boolean, default: true },
    /** The dialog's ID; its parts' IDs are derived from it. Generated when absent. */
    id: String,
  },
  emits: { "update:open": (_open: boolean) => true },
  slots: Object as SlotsType<{
    default?: (state: { open: boolean; close: () => void }) => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    const binding = useCoreController(() =>
      createDialogController({
        id: props.id ?? generatedId,
        defaultOpen: props.defaultOpen,
        open: () => props.open,
        onOpenChange: (open) => emit("update:open", open),
        modal: () => props.modal,
        // The content is rendered only while open.
        closedContent: "unmounted",
      }),
    );
    DialogContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-dialog", attrs.class] },
        slots.default?.({ open: controller.isOpen(), close: controller.close }),
      );
    };
  },
});

export const DialogTrigger = defineComponent({
  name: "WuiDialogTrigger",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read } = DialogContext.use("DialogTrigger");
    return () =>
      h(
        "button",
        {
          ...partProps(read().getTriggerProps(), { type: "button", ...attrs }),
          class: ["wui-dialog__trigger", attrs.class],
        },
        slots.default?.(),
      );
  },
});

export const DialogContent = defineComponent({
  name: "WuiDialogContent",
  inheritAttrs: false,
  props: {
    /** Where the open dialog is rendered, through Vue's `Teleport`. */
    to: { type: String, default: "body" },
    /** Render it where it is written instead of teleporting it. */
    inline: Boolean,
  },
  setup(props, { attrs, slots }) {
    const { read } = DialogContext.use("DialogContent");
    const content = ref<HTMLElement | null>(null);
    useFocusMoves({ open: () => read().isOpen(), content: () => content.value });
    const trap = (event: Event) => {
      if (read().isModal()) trapFocus(event as KeyboardEvent, content.value);
    };
    return () => {
      const controller = read();
      const open = controller.isOpen()
        ? [
            h("div", {
              ...partProps(controller.getOverlayProps()),
              class: "wui-dialog__overlay",
            }),
            h(
              "div",
              {
                ...partProps(controller.getContentProps(), withListener(attrs, "onKeydown", trap)),
                ref: content,
                class: ["wui-dialog__content", attrs.class],
              },
              slots.default?.(),
            ),
          ]
        : [];
      return h(Teleport, { to: props.to, disabled: props.inline }, open);
    };
  },
});

export const DialogTitle = defineComponent({
  name: "WuiDialogTitle",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read } = DialogContext.use("DialogTitle");
    return () =>
      h(
        "h2",
        { ...partProps(read().getTitleProps(), attrs), class: ["wui-dialog__title", attrs.class] },
        slots.default?.(),
      );
  },
});

export const DialogDescription = defineComponent({
  name: "WuiDialogDescription",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read } = DialogContext.use("DialogDescription");
    return () =>
      h(
        "p",
        {
          ...partProps(read().getDescriptionProps(), attrs),
          class: ["wui-dialog__description", attrs.class],
        },
        slots.default?.(),
      );
  },
});

export const DialogClose = defineComponent({
  name: "WuiDialogClose",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read } = DialogContext.use("DialogClose");
    return () => {
      // Content of its own names the button; an empty one is named "Close".
      const children = slots.default?.();
      const dom = read().getCloseProps({ label: children === undefined ? undefined : null });
      return h(
        "button",
        { ...partProps(dom, attrs), class: ["wui-dialog__close", attrs.class] },
        children ?? "×",
      );
    };
  },
});
