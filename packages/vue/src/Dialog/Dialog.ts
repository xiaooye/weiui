// Generated from packages/core/src/blueprint/components/dialog.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated cf51a439fa1dff75
import {
  afterExit,
  createDialogController,
  type DialogController,
  keepShellDock,
  layerSupport,
  showUnanchoredOverlay,
  watchSheetDrag,
} from "@weiui/core";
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
import { asChild } from "../binding/as-child";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { glyph } from "../binding/glyphs";
import {
  allowsEscape,
  askOnEscape,
  trapFocus,
  useFocusMoves,
  useOutsidePress,
} from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { onRise, whileOn } from "../binding/when";

export const DialogContext = /* @__PURE__ */ createContext<BindingOf<DialogController>>("Dialog");

/** The classes of DialogContent's variants, by prop and value. */
const dialogContentVariants = {
  size: {
    sm: "wui-dialog__content--sm",
    md: "wui-dialog__content--md",
    lg: "wui-dialog__content--lg",
    full: "wui-dialog__content--full",
    screen: "wui-dialog__content--screen",
  },
  placement: { center: "", top: "wui-dialog__content--top" },
} as const;

export const Dialog = /* @__PURE__ */ defineComponent({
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
    const env = useConfig();
    const generatedId = useId();
    ownerHeld("Dialog", props, ["open"]);
    const binding = bindController(() =>
      createDialogController({
        modal: () => props.modal,
        outsideInteraction: "reported",
        id: props.id ?? generatedId,
        open: () => props.open,
        defaultOpen: props.defaultOpen,
        onOpenChange: (value) => emit("update:open", value),
        closedContent: "unmounted",
        locale: () => env().locale,
        strings: () => env().strings?.dialog,
      }),
    );
    DialogContext.provide(binding);
    return () => {
      const controller = binding.read();
      return slots.default?.({ open: controller.isOpen(), close: controller.close });
    };
  },
});

export const DialogTrigger = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("button", ownProps, slots.default?.()))({
        ...partProps(controller.getTriggerProps(), { type: "button", ...attrs }),
        ...diagnosed({ name: "DialogTrigger", visible: "DialogTrigger" }, props.asChild),
        class: ["wui-dialog__trigger", attrs.class],
      });
    };
  },
});

export const DialogContent = /* @__PURE__ */ defineComponent({
  name: "WuiDialogContent",
  inheritAttrs: false,
  props: {
    /** `dark` has what it holds in the dark theme, whatever the page's: a film. */
    tone: { type: String as PropType<"dark"> },
    /**
     * With `size="screen"`, leaves the AppShellDock of the page in reach, over it: a film, and
     * the player under it.
     */
    keepDock: Boolean,
    /**
     * With `size="screen"`, whether a finger that pulls it down closes it. Off for what is swiped
     * up and down itself.
     */
    swipeable: { type: Boolean, default: true },
    /**
     * Called when a press lands outside the dialog content. Call `event.preventDefault()` to keep
     * it open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
    /**
     * Called when Escape is pressed, or the browser asks for the dialog to close (Android's
     * back). Call `event.preventDefault()` to keep it open.
     */
    onEscapeKeyDown: { type: Function as PropType<(event: KeyboardEvent) => void> },
    /**
     * @remarks Size of the dialog panel. `screen` is no panel: it covers the window, edge to
     * edge, and keeps what it holds clear of the safe areas. A ScrollArea in it has the height
     * the rest leaves, and a Stack that is last in it reaches the end of the window.
     */
    size: { type: String as PropType<"sm" | "md" | "lg" | "full" | "screen">, default: undefined },
    /**
     * @remarks Where the panel stands: in the middle of the window, or at its `top`, where it
     * grows downwards as it comes to hold more (a search).
     */
    placement: { type: String as PropType<"center" | "top">, default: undefined },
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
  setup(supplied, { attrs, slots }) {
    const env = useConfig();
    const fallback = { size: "md", placement: "center" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.DialogContent?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const root = DialogContext.use("DialogContent");
    const content = ref<HTMLElement | null>(null);
    // The top layer, known once on the page: the server, and hydration, render the content where it is written.
    const native = ref(false);
    const known = ref(false);
    onMounted(() => {
      const support = layerSupport(document);
      native.value = root.read().isModal() && !props.keepDock ? support.modal : support.popover;
      known.value = true;
    });
    useOutsidePress(
      () => [content.value],
      root.controller,
      () => root.read().isOpen(),
      () => props.onInteractOutside,
    );
    useFocusMoves({
      open: () => known.value && root.read().isOpen(),
      content: () => content.value,
      layer: (element: HTMLElement) =>
        showUnanchoredOverlay(element, {
          modal: root.read().isModal() && !props.keepDock,
          lockScroll: root.read().isModal(),
          onDismiss: () => {
            if (allowsEscape(props.onEscapeKeyDown)) root.read().close();
          },
        }),
    });
    const localOpened = ref(root.read().isOpen());
    whileOn(
      () => root.read().isOpen() && props.keepDock,
      () => keepShellDock(content.value),
    );
    whileOn(
      () => root.read().isOpen() && props.size === "screen" && props.swipeable,
      () => watchSheetDrag(content.value, root.read().close),
    );
    onRise(
      () => root.read().isOpen() && (props.size === "screen" || props.placement === "top"),
      () => {
        localOpened.value = true;
      },
    );
    whileOn(
      () =>
        (props.size === "screen" || props.placement === "top") &&
        localOpened.value &&
        !root.read().isOpen(),
      () =>
        afterExit(content.value, () => {
          localOpened.value = false;
        }),
    );
    return () => {
      const controller = root.read();
      const open =
        controller.isOpen() ||
        ((props.size === "screen" || props.placement === "top") && localOpened.value)
          ? [
              ...(native.value || !(controller.isModal() && !props.keepDock)
                ? []
                : [
                    h("div", {
                      ...partProps(controller.getOverlayProps()),
                      class: "wui-dialog__overlay",
                    }),
                  ]),
              ((ownProps) =>
                props.asChild
                  ? asChild(slots.default?.(), ownProps)
                  : h("dialog", ownProps, slots.default?.()))({
                ...partProps(
                  controller.getContentProps({
                    modal: controller.isModal() && !props.keepDock,
                    onEscapeKeyDown: askOnEscape(props.onEscapeKeyDown),
                  }),
                  withListener({ tabindex: "-1", ...attrs }, "onKeydown", (event: Event) => {
                    if (root.read().isModal() && !props.keepDock)
                      trapFocus(event as KeyboardEvent, content.value);
                  }),
                ),
                ref: content,
                ...diagnosed({ overlay: ["Dialog", "DialogTitle"] }),
                class: [
                  "wui-dialog__content",
                  props.tone === "dark" && "dark",
                  dialogContentVariants.size[props.size],
                  dialogContentVariants.placement[props.placement],
                  attrs.class,
                ],
              }),
            ]
          : [];
      return h(
        Teleport,
        { to: props.to, disabled: props.inline || !known.value || native.value },
        open,
      );
    };
  },
});

/**
 * The layer that dims the page behind a modal dialog. The content renders one itself where the
 * browser has no top layer (where it has one, `::backdrop` dims the page).
 */
export const DialogOverlay = /* @__PURE__ */ defineComponent({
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

export const DialogTitle = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("h2", ownProps, slots.default?.()))({
        ...partProps(controller.getTitleProps(), attrs),
        class: ["wui-dialog__title", attrs.class],
      });
    };
  },
});

export const DialogDescription = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild ? asChild(slots.default?.(), ownProps) : h("p", ownProps, slots.default?.()))(
        {
          ...partProps(controller.getDescriptionProps(), attrs),
          class: ["wui-dialog__description", attrs.class],
        },
      );
    };
  },
});

export const DialogClose = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.() ?? glyph("close"), ownProps)
          : h("button", ownProps, slots.default?.() ?? glyph("close")))({
        ...partProps(
          controller.getCloseProps({ label: slots.default !== undefined ? null : undefined }),
          attrs,
        ),
        ...diagnosed({ name: "DialogClose", visible: "DialogClose" }, props.asChild),
        class: ["wui-dialog__close", attrs.class],
      });
    };
  },
});
