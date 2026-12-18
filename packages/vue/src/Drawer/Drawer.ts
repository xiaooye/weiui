// Generated from packages/core/src/blueprint/components/drawer.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated dd4b2da3cc887173
import {
  createDrawerController,
  type DrawerController,
  type DrawerSide,
  layerSupport,
  readDirection,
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
import { createContext } from "../binding/context";
import { glyph } from "../binding/glyphs";
import { askOnEscape, onRise, trapFocus, useFocusMoves, useOutsidePress } from "../binding/page";
import { addStyle, partProps, withListener } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";
import { asChild } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const DrawerContext = createContext<BindingOf<DrawerController>>("Drawer");

export const Drawer = defineComponent({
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
  },
  emits: { "update:open": (_value: boolean) => true },
  slots: Object as SlotsType<{
    default?: (scope: { open: boolean; close: () => void }) => VNode[];
  }>,
  setup(props, { emit, slots }) {
    const env = useWeiUI();
    const generatedId = useId();
    const binding = bindController(() =>
      createDrawerController({
        side: () => props.side,
        swipeable: () => !env.reducedMotion(),
        direction: readDirection,
        id: props.id ?? generatedId,
        open: () => props.open,
        defaultOpen: props.defaultOpen,
        onOpenChange: (value) => emit("update:open", value),
        closedContent: "unmounted",
        strings: () => env.strings("dialog"),
        ignoreHandledEscape: true,
        outsideInteraction: "reported",
        locale: () => env.locale(),
      }),
    );
    DrawerContext.provide(binding);
    return () => {
      const controller = binding.read();
      return slots.default?.({ open: controller.isOpen(), close: controller.close });
    };
  },
});

export const DrawerTrigger = defineComponent({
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
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getTriggerProps(), { type: "button", ...attrs }),
            class: [attrs.class],
          })
        : h(
            "button",
            {
              ...partProps(controller.getTriggerProps(), { type: "button", ...attrs }),
              class: [attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

/** The drawer itself: name it with `aria-label` or `aria-labelledby`. */
export const DrawerContent = defineComponent({
  name: "WuiDrawerContent",
  inheritAttrs: false,
  props: {
    /**
     * Called when a press lands outside the drawer content. Call `event.preventDefault()` to keep
     * it open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
    /** Called when Escape is pressed. Call `event.preventDefault()` to keep the drawer open. */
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
              ...(native.value
                ? []
                : [
                    h("div", {
                      ...partProps(controller.getOverlayProps()),
                      class: "wui-drawer-overlay",
                    }),
                  ]),
              props.asChild
                ? asChild(
                    slots.default?.(),
                    addStyle(
                      {
                        ...partProps(
                          controller.getContentProps({
                            onEscapeKeyDown: askOnEscape(props.onEscapeKeyDown),
                          }),
                          withListener(
                            { tabindex: "-1", ...attrs },
                            "onKeydown",
                            (event: Event) => {
                              if (root.read().isModal())
                                trapFocus(event as KeyboardEvent, content.value);
                            },
                          ),
                        ),
                        ref: content,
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
                  )
                : h(
                    "dialog",
                    addStyle(
                      {
                        ...partProps(
                          controller.getContentProps({
                            onEscapeKeyDown: askOnEscape(props.onEscapeKeyDown),
                          }),
                          withListener(
                            { tabindex: "-1", ...attrs },
                            "onKeydown",
                            (event: Event) => {
                              if (root.read().isModal())
                                trapFocus(event as KeyboardEvent, content.value);
                            },
                          ),
                        ),
                        ref: content,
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
                    slots.default?.(),
                  ),
            ]
          : [];
      return h(Teleport, { to: props.to, disabled: props.inline || native.value }, open);
    };
  },
});

export const DrawerHeader = defineComponent({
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
      return props.asChild
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-drawer__header", attrs.class] })
        : h("div", { ...attrs, class: ["wui-drawer__header", attrs.class] }, slots.default?.());
    };
  },
});

export const DrawerFooter = defineComponent({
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
      return props.asChild
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-drawer__footer", attrs.class] })
        : h("div", { ...attrs, class: ["wui-drawer__footer", attrs.class] }, slots.default?.());
    };
  },
});

export const DrawerClose = defineComponent({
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
      return props.asChild
        ? asChild(slots.default?.() ?? glyph("close"), {
            ...partProps(
              controller.getCloseProps({ label: slots.default !== undefined ? null : undefined }),
              attrs,
            ),
            class: [attrs.class],
          })
        : h(
            "button",
            {
              ...partProps(
                controller.getCloseProps({ label: slots.default !== undefined ? null : undefined }),
                attrs,
              ),
              class: [attrs.class],
            },
            slots.default?.() ?? glyph("close"),
          );
    };
  },
});
