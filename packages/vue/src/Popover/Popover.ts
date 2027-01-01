// Generated from packages/core/src/blueprint/components/popover.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 3f2f9a42a605afd5
import {
  afterExit,
  createPopoverController,
  type PopoverController,
  showOverlay,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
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
  useScrollOutside,
} from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { onRise, whileOn } from "../binding/when";

export const PopoverContext = /* @__PURE__ */ createContext<
  BindingOf<PopoverController> & {
    readonly side: () => "top" | "bottom" | "start" | "end" | "left" | "right";
    readonly align: () => "start" | "center" | "end";
    readonly offset: () => number;
    readonly collisionPadding: () => number;
  }
>("Popover");

export const Popover = /* @__PURE__ */ defineComponent({
  name: "WuiPopover",
  inheritAttrs: false,
  props: {
    /** Whether the popover is modal: the runtime traps focus in its content while it is open. */
    modal: { type: Boolean, default: false },
    /**
     * Whether the popover stays open while something it is not in scrolls. Off by default: such a
     * scroll moves the trigger, so the content would float in a stale place, and closes it
     * instead. For an owner that keeps the anchor in sync itself.
     */
    stickyOnScroll: { type: Boolean, default: false },
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /** The open at first, while it holds its own state. */
    defaultOpen: Boolean,
    /** The side of its trigger it opens on; `start` and `end` follow the writing direction. */
    side: {
      type: String as PropType<"top" | "bottom" | "start" | "end" | "left" | "right">,
      default: "bottom",
    },
    /** Where it lines up along that side. */
    align: { type: String as PropType<"start" | "center" | "end">, default: "start" },
    /** The gap between the trigger and it, in pixels. */
    offset: { type: Number, default: 8 },
    /** How close to the viewport's edges it may come where it is placed by measuring, in pixels. */
    collisionPadding: { type: Number, default: 8 },
  },
  emits: { "update:open": (_value: boolean) => true },
  slots: Object as SlotsType<{
    default?: (scope: { open: boolean; close: () => void }) => VNode[];
  }>,
  setup(props, { emit, slots }) {
    const env = useConfig();
    const generatedId = useId();
    ownerHeld("Popover", props, ["open"]);
    const binding = bindController(() =>
      createPopoverController({
        modal: () => props.modal,
        stickyOnScroll: () => props.stickyOnScroll,
        id: props.id ?? generatedId,
        open: () => props.open,
        defaultOpen: props.defaultOpen,
        onOpenChange: (value) => emit("update:open", value),
        closedContent: "unmounted",
        locale: () => env().locale,
        strings: () => env().strings?.popover,
      }),
    );
    PopoverContext.provide({
      ...binding,
      side: () => props.side,
      align: () => props.align,
      offset: () => props.offset,
      collisionPadding: () => props.collisionPadding,
    });
    return () => {
      const controller = binding.read();
      return slots.default?.({ open: controller.isOpen(), close: controller.close });
    };
  },
});

export const PopoverTrigger = /* @__PURE__ */ defineComponent({
  name: "WuiPopoverTrigger",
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
    const root = PopoverContext.use("PopoverTrigger");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("button", ownProps, slots.default?.()))({
        ...partProps(controller.getTriggerProps(), { type: "button", ...attrs }),
        ...diagnosed({ name: "PopoverTrigger", visible: "PopoverTrigger" }, props.asChild),
        class: ["wui-popover__trigger", attrs.class],
      });
    };
  },
});

/** The popover's content, a dialog: name it with `aria-label` or `aria-labelledby`. */
export const PopoverContent = /* @__PURE__ */ defineComponent({
  name: "WuiPopoverContent",
  inheritAttrs: false,
  props: {
    /**
     * Called when a press lands outside the content. Call `event.preventDefault()` to keep it
     * open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
    /**
     * Called when Escape is pressed, or the browser asks for it to close (Android's back). Call
     * `event.preventDefault()` to keep it open.
     */
    onEscapeKeyDown: { type: Function as PropType<(event: KeyboardEvent) => void> },
    /**
     * Called as focus moves into the content on open. Call `event.preventDefault()` to keep focus
     * where it is.
     */
    onOpenAutoFocus: { type: Function as PropType<(event: Event) => void> },
    /** Called as focus returns on close. Call `event.preventDefault()` to leave focus alone. */
    onCloseAutoFocus: { type: Function as PropType<(event: Event) => void> },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = PopoverContext.use("PopoverContent");
    const content = ref<HTMLElement | null>(null);
    useOutsidePress(
      () => [content.value],
      root.controller,
      () => root.read().isOpen(),
      () => props.onInteractOutside,
    );
    useScrollOutside(
      () => content.value,
      () => root.controller.scrollOutside(),
      () => root.read().isOpen(),
    );
    useFocusMoves({
      open: () => root.read().isOpen(),
      content: () => content.value,
      askEnter: () => props.onOpenAutoFocus,
      askBack: () => props.onCloseAutoFocus,
      layer: (element: HTMLElement) =>
        showOverlay(element, {
          anchored: true,
          side: root.side(),
          align: root.align(),
          offset: root.offset(),
          padding: root.collisionPadding(),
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
    whileOn(
      () => localOpened.value && !root.read().isOpen(),
      () =>
        afterExit(content.value, () => {
          localOpened.value = false;
        }),
    );
    return () => {
      const controller = root.read();
      if (!(controller.isOpen() || localOpened.value)) return null;
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(
          controller.getContentProps({ onEscapeKeyDown: askOnEscape(props.onEscapeKeyDown) }),
          withListener(attrs, "onKeydown", (event: Event) => {
            if (root.read().isModal()) trapFocus(event as KeyboardEvent, content.value);
          }),
        ),
        ref: content,
        ...diagnosed({ overlay: ["Popover"] }),
        class: ["wui-popover__content", attrs.class],
      });
    };
  },
});

export const PopoverClose = /* @__PURE__ */ defineComponent({
  name: "WuiPopoverClose",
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
    const root = PopoverContext.use("PopoverClose");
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
        ...diagnosed({ name: "PopoverClose", visible: "PopoverClose" }, props.asChild),
        class: ["wui-popover__close", attrs.class],
      });
    };
  },
});

/** An arrow on the edge that faces the trigger, pointing at its middle. */
export const PopoverArrow = /* @__PURE__ */ defineComponent({
  name: "WuiPopoverArrow",
  inheritAttrs: false,
  props: {
    /** Its size, in pixels. */
    size: { type: Number, default: 8 },
  },
  setup(props, { attrs }) {
    const root = PopoverContext.use("PopoverArrow");
    return () => {
      const controller = root.read();
      return h("span", {
        ...partProps(controller.getArrowProps(), { ...attrs, "data-arrow-size": props.size }),
        class: ["wui-popover__arrow", attrs.class],
      });
    };
  },
});
