// Generated from packages/core/src/blueprint/components/dialog.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 1bfccae849e16b12
import { createDialogController, type DialogController, layerSupport } from "@weiui/core";
import {
  defineComponent,
  h,
  onMounted,
  type PropType,
  ref,
  type SlotsType,
  Teleport,
  useId,
  type VNode,
} from "vue";
import { createContext } from "../binding/context";
import { glyph } from "../binding/glyphs";
import { askOnEscape, trapFocus, useFocusMoves, useOutsidePress } from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";
import { asChild } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const DialogContext = createContext<BindingOf<DialogController>>("Dialog");

/** The classes of DialogContent's variants, by prop and value. */
const dialogContentVariants = {
  size: {
    sm: "wui-dialog__content--sm",
    md: "wui-dialog__content--md",
    lg: "wui-dialog__content--lg",
    full: "wui-dialog__content--full",
  },
} as const;

export const Dialog = defineComponent({
  name: "WuiDialog",
  inheritAttrs: false,
  props: {
    /**
     * Whether the dialog is modal: the content says so in `aria-modal`, and the runtime traps
     * focus in it.
     */
    modal: { type: Boolean, default: true },
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /** The open at first, while it holds its own state. */
    defaultOpen: Boolean,
  },
  emits: { "update:open": (_value: boolean) => true },
  slots: Object as SlotsType<{
    default?: (scope: { open: boolean; close: () => void }) => VNode[];
  }>,
  setup(props, { emit, slots }) {
    const env = useWeiUI();
    const generatedId = useId();
    const binding = bindController(() =>
      createDialogController({
        modal: () => props.modal,
        id: props.id ?? generatedId,
        open: () => props.open,
        defaultOpen: props.defaultOpen,
        onOpenChange: (value) => emit("update:open", value),
        closedContent: "unmounted",
        locale: () => env.locale(),
        strings: () => env.strings("dialog"),
      }),
    );
    DialogContext.provide(binding);
    return () => {
      const controller = binding.read();
      return slots.default?.({ open: controller.isOpen(), close: controller.close });
    };
  },
});

export const DialogTrigger = defineComponent({
  name: "WuiDialogTrigger",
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
    const root = DialogContext.use("DialogTrigger");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getTriggerProps(), { type: "button", ...attrs }),
            class: ["wui-dialog__trigger", attrs.class],
          })
        : h(
            "button",
            {
              ...partProps(controller.getTriggerProps(), { type: "button", ...attrs }),
              class: ["wui-dialog__trigger", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

export const DialogContent = defineComponent({
  name: "WuiDialogContent",
  inheritAttrs: false,
  props: {
    /**
     * Called when a press lands outside the dialog content. Call `event.preventDefault()` to keep
     * it open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
    /** Called when Escape is pressed. Call `event.preventDefault()` to keep the dialog open. */
    onEscapeKeyDown: { type: Function as PropType<(event: KeyboardEvent) => void> },
    size: { type: String as PropType<"sm" | "md" | "lg" | "full">, default: "md" },
    /**
     * Where the open content is rendered (a CSS selector) where the browser has no top layer for
     * it. In the top layer it is rendered where it is written.
     */
    to: { type: String, default: "body" },
    /** Render the open content where it is written instead of moving it to `to`. */
    inline: Boolean,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = DialogContext.use("DialogContent");
    const content = ref<HTMLElement | null>(null);
    useOutsidePress(
      () => [content.value],
      root.controller,
      () => root.read().isOpen(),
      () => props.onInteractOutside,
    );
    useFocusMoves({
      open: () => root.read().isOpen(),
      content: () => content.value,
      layer: () => ({
        modal: root.read().isModal(),
        lockScroll: root.read().isModal(),
        onDismiss: () => root.read().close(),
      }),
    });
    // The top layer, known once on the page: the server, and hydration, render the fallback.
    const native = ref(false);
    onMounted(() => {
      const support = layerSupport(document);
      native.value = root.read().isModal() ? support.modal : support.popover;
    });
    return () => {
      const controller = root.read();
      const open = controller.isOpen()
        ? [
            ...(native.value
              ? []
              : [
                  h("div", {
                    ...partProps(controller.getOverlayProps()),
                    class: "wui-dialog__overlay",
                  }),
                ]),
            props.asChild
              ? asChild(slots.default?.(), {
                  ...partProps(
                    controller.getContentProps({
                      onEscapeKeyDown: askOnEscape(props.onEscapeKeyDown),
                    }),
                    withListener({ tabindex: "-1", ...attrs }, "onKeydown", (event: Event) => {
                      if (root.read().isModal()) trapFocus(event as KeyboardEvent, content.value);
                    }),
                  ),
                  ref: content,
                  class: [
                    "wui-dialog__content",
                    dialogContentVariants.size[props.size],
                    attrs.class,
                  ],
                })
              : h(
                  "dialog",
                  {
                    ...partProps(
                      controller.getContentProps({
                        onEscapeKeyDown: askOnEscape(props.onEscapeKeyDown),
                      }),
                      withListener({ tabindex: "-1", ...attrs }, "onKeydown", (event: Event) => {
                        if (root.read().isModal()) trapFocus(event as KeyboardEvent, content.value);
                      }),
                    ),
                    ref: content,
                    class: [
                      "wui-dialog__content",
                      dialogContentVariants.size[props.size],
                      attrs.class,
                    ],
                  },
                  slots.default?.(),
                ),
          ]
        : [];
      return h(Teleport, { to: props.to, disabled: props.inline || native.value }, open);
    };
  },
});

/**
 * The layer that dims the page behind a modal dialog. The content renders one itself where the
 * browser has no top layer (where it has one, `::backdrop` dims the page).
 */
export const DialogOverlay = defineComponent({
  name: "WuiDialogOverlay",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const root = DialogContext.use("DialogOverlay");
    return () => {
      const controller = root.read();
      return h("div", {
        ...partProps(controller.getOverlayProps(), attrs),
        class: ["wui-dialog__overlay", attrs.class],
      });
    };
  },
});

export const DialogTitle = defineComponent({
  name: "WuiDialogTitle",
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
    const root = DialogContext.use("DialogTitle");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getTitleProps(), attrs),
            class: ["wui-dialog__title", attrs.class],
          })
        : h(
            "h2",
            {
              ...partProps(controller.getTitleProps(), attrs),
              class: ["wui-dialog__title", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

export const DialogDescription = defineComponent({
  name: "WuiDialogDescription",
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
    const root = DialogContext.use("DialogDescription");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getDescriptionProps(), attrs),
            class: ["wui-dialog__description", attrs.class],
          })
        : h(
            "p",
            {
              ...partProps(controller.getDescriptionProps(), attrs),
              class: ["wui-dialog__description", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

export const DialogClose = defineComponent({
  name: "WuiDialogClose",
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
    const root = DialogContext.use("DialogClose");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.() ?? glyph("close"), {
            ...partProps(
              controller.getCloseProps({ label: slots.default !== undefined ? null : undefined }),
              attrs,
            ),
            class: ["wui-dialog__close", attrs.class],
          })
        : h(
            "button",
            {
              ...partProps(
                controller.getCloseProps({ label: slots.default !== undefined ? null : undefined }),
                attrs,
              ),
              class: ["wui-dialog__close", attrs.class],
            },
            slots.default?.() ?? glyph("close"),
          );
    };
  },
});
