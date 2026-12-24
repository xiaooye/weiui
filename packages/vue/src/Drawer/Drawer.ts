// Generated from packages/core/src/blueprint/components/drawer.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 199499b9bd6e75d8
import {
  createDrawerController,
  type DrawerController,
  type DrawerSide,
  dialogStrings,
  layerSupport,
  readDirection,
  showUnanchoredOverlay,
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
import { stringsOf, useConfig, useReducedMotion } from "../binding/config";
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
import { addStyle, partProps, withListener } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { onRise } from "../binding/when";

export const DrawerContext = /* @__PURE__ */ createContext<BindingOf<DrawerController>>("Drawer");

export const Drawer = /* @__PURE__ */ defineComponent({
  name: "WuiDrawer",
  inheritAttrs: false,
  props: {
    side: { type: String as PropType<DrawerSide>, default: "right" },
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /** The open at first, while it holds its own state. */
    defaultOpen: Boolean,
    /**
     * Whether the dialog is modal: the content says so in `aria-modal`, and the runtime traps
     * focus in it.
     */
    modal: { type: Boolean, default: true },
  },
  emits: { "update:open": (_value: boolean) => true },
  slots: Object as SlotsType<{
    default?: (scope: { open: boolean; close: () => void }) => VNode[];
  }>,
  setup(props, { emit, slots }) {
    const env = useConfig();
    const readReducedMotion = useReducedMotion();
    const generatedId = useId();
    ownerHeld("Drawer", props, ["open"]);
    const binding = bindController(() =>
      createDrawerController({
        side: () => props.side,
        swipeable: () => !readReducedMotion(),
        direction: readDirection,
        id: props.id ?? generatedId,
        open: () => props.open,
        defaultOpen: props.defaultOpen,
        onOpenChange: (value) => emit("update:open", value),
        closedContent: "unmounted",
        strings: () => stringsOf(env, "dialog", dialogStrings),
        ignoreHandledEscape: true,
        modal: () => props.modal,
        outsideInteraction: "reported",
        locale: () => env().locale,
      }),
    );
    DrawerContext.provide(binding);
    return () => {
      const controller = binding.read();
      return slots.default?.({ open: controller.isOpen(), close: controller.close });
    };
  },
});

export const DrawerTrigger = /* @__PURE__ */ defineComponent({
  name: "WuiDrawerTrigger",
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
    const root = DrawerContext.use("DrawerTrigger");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("button", ownProps, slots.default?.()))({
        ...partProps(controller.getTriggerProps(), { type: "button", ...attrs }),
        ...diagnosed({ name: "DrawerTrigger", visible: "DrawerTrigger" }, props.asChild),
        class: [attrs.class],
      });
    };
  },
});

/** The drawer itself: name it with `aria-label` or `aria-labelledby`. */
export const DrawerContent = /* @__PURE__ */ defineComponent({
  name: "WuiDrawerContent",
  inheritAttrs: false,
  props: {
    /**
     * Called when a press lands outside the drawer content. Call `event.preventDefault()` to keep
     * it open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
    /**
     * Called when Escape is pressed, or the browser asks for the drawer to close (Android's
     * back). Call `event.preventDefault()` to keep it open.
     */
    onEscapeKeyDown: { type: Function as PropType<(event: KeyboardEvent) => void> },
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
    const root = DrawerContext.use("DrawerContent");
    const content = ref<HTMLElement | null>(null);
    // The top layer, known once on the page: the server, and hydration, render the content where it is written.
    const native = ref(false);
    const known = ref(false);
    onMounted(() => {
      const support = layerSupport(document);
      native.value = root.read().isModal() ? support.modal : support.popover;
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
          modal: root.read().isModal(),
          lockScroll: root.read().isModal(),
          onDismiss: () => {
            if (allowsEscape(props.onEscapeKeyDown)) root.read().close();
          },
        }),
    });
    const localOpened = ref(root.read().isOpen());
    onRise(
      () => root.read().isOpen(),
      () => {
        localOpened.value = true;
      },
    );
    return () => {
      const controller = root.read();
      const open =
        controller.isOpen() || localOpened.value
          ? [
              ...(native.value || !controller.isModal()
                ? []
                : [
                    h("div", {
                      ...partProps(controller.getOverlayProps()),
                      class: "wui-drawer-overlay",
                    }),
                  ]),
              ((ownProps) =>
                props.asChild
                  ? asChild(slots.default?.(), ownProps)
                  : h("dialog", ownProps, slots.default?.()))(
                addStyle(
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
                    ...diagnosed({ overlay: ["Drawer"] }),
                    class: [
                      "wui-drawer",
                      controller.getSide() === "left" && "wui-drawer--left",
                      controller.getSide() === "right" && "wui-drawer--right",
                      controller.getSide() === "top" && "wui-drawer--top",
                      controller.getSide() === "bottom" && "wui-drawer--bottom",
                      controller.getSide() === "start" && "wui-drawer--start",
                      controller.getSide() === "end" && "wui-drawer--end",
                      attrs.class,
                    ],
                  },
                  { transition: root.state.value.dragOffset === 0 ? undefined : "none" },
                ),
              ),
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

export const DrawerHeader = /* @__PURE__ */ defineComponent({
  name: "WuiDrawerHeader",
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
          : h("div", ownProps, slots.default?.()))({
        ...attrs,
        class: ["wui-drawer__header", attrs.class],
      });
    };
  },
});

export const DrawerFooter = /* @__PURE__ */ defineComponent({
  name: "WuiDrawerFooter",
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
          : h("div", ownProps, slots.default?.()))({
        ...attrs,
        class: ["wui-drawer__footer", attrs.class],
      });
    };
  },
});

export const DrawerClose = /* @__PURE__ */ defineComponent({
  name: "WuiDrawerClose",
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
    const root = DrawerContext.use("DrawerClose");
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
        ...diagnosed({ name: "DrawerClose", visible: "DrawerClose" }, props.asChild),
        class: [attrs.class],
      });
    };
  },
});
