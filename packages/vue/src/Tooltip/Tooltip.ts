// Generated from packages/core/src/blueprint/components/tooltip.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 14db1ccf16180646
import {
  afterExit,
  createTooltipController,
  layerSupport,
  showOverlay,
  type TooltipController,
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
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useDocumentKeys, useOverlayLayer } from "../binding/page";
import { partProps, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { onRise, whileOn } from "../binding/when";
import { TooltipProviderContext } from "../TooltipProvider/TooltipProvider";

export const TooltipContext = /* @__PURE__ */ createContext<
  BindingOf<TooltipController> & {
    readonly side: () => "top" | "bottom" | "start" | "end" | "left" | "right";
    readonly align: () => "start" | "center" | "end";
    readonly offset: () => number;
  }
>("Tooltip");

export const Tooltip = /* @__PURE__ */ defineComponent({
  name: "WuiTooltip",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * Milliseconds between the ask to open (hover, focus) and the opening. While it is nothing,
     * the group's (`group.openDelay()`), else none.
     */
    openDelay: Number,
    /**
     * Milliseconds between the ask to close (leave, blur) and the closing: the time a pointer has
     * to cross from the trigger onto the tooltip, which stays while it is hovered (WCAG 1.4.13).
     */
    closeDelay: { type: Number, default: 150 },
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /** Whether it starts open, while no owner holds its state. */
    defaultOpen: { type: Boolean, default: false },
    /** The side of its trigger it opens on; `start` and `end` follow the writing direction. */
    side: {
      type: String as PropType<"top" | "bottom" | "start" | "end" | "left" | "right">,
      default: "top",
    },
    /** Where it lines up along that side. */
    align: { type: String as PropType<"start" | "center" | "end">, default: "center" },
    /** The gap between the trigger and it, in pixels. */
    offset: { type: Number, default: 8 },
  },
  emits: { "update:open": (_value: boolean) => true },
  slots: Object as SlotsType<{ default?: (scope: { open: boolean }) => VNode[] }>,
  setup(props, { emit, slots }) {
    const generatedId = useId();
    const tooltipProvider = TooltipProviderContext.optional();
    ownerHeld("Tooltip", props, ["open"]);
    const binding = bindController(
      () =>
        createTooltipController({
          id: props.id ?? generatedId,
          openDelay: () => props.openDelay,
          closeDelay: () => props.closeDelay,
          open: () => props.open,
          defaultOpen: props.defaultOpen,
          onOpenChange: (value) => emit("update:open", value),
          group: tooltipProvider?.read(),
        }),
      (controller) => controller.cancelPending(),
    );
    TooltipContext.provide({
      ...binding,
      side: () => props.side,
      align: () => props.align,
      offset: () => props.offset,
    });
    useDocumentKeys(
      () => binding.read().isOpen(),
      (event) => binding.controller.documentKeyDown(event),
    );
    return () => {
      const controller = binding.read();
      return slots.default?.({ open: controller.isOpen() });
    };
  },
});

/**
 * The element the tooltip describes: the consumer's own single child (a button, a link), which
 * takes the trigger's props.
 */
export const TooltipTrigger = /* @__PURE__ */ defineComponent({
  name: "WuiTooltipTrigger",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = TooltipContext.use("TooltipTrigger");
    return () => {
      const controller = root.read();
      return asChild(slots.default?.(), {
        ...partProps(
          controller.getTriggerProps({
            describedBy: attrs["aria-describedby"] as string | undefined,
          }),
          without(attrs, ["aria-describedby"]),
        ),
        ...diagnosed({ trigger: true }),
        class: [attrs.class],
      });
    };
  },
});

export const TooltipContent = /* @__PURE__ */ defineComponent({
  name: "WuiTooltipContent",
  inheritAttrs: false,
  props: {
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
    const root = TooltipContext.use("TooltipContent");
    const content = ref<HTMLElement | null>(null);
    // The top layer, known once on the page: the server, and hydration, render the content where it is written.
    const native = ref(false);
    const known = ref(false);
    onMounted(() => {
      const support = layerSupport(document);
      native.value = support.popover;
      known.value = true;
    });
    useOverlayLayer(
      () => known.value && root.read().isOpen(),
      () => content.value,
      (element: HTMLElement) =>
        showOverlay(element, {
          anchored: true,
          side: root.side(),
          align: root.align(),
          offset: root.offset(),
        }),
    );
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
      const open =
        controller.isOpen() || localOpened.value
          ? [
              ((ownProps) =>
                props.asChild
                  ? asChild(slots.default?.(), ownProps)
                  : h("span", ownProps, slots.default?.()))({
                ...partProps(controller.getContentProps(), attrs),
                ref: content,
                ...diagnosed({ overlay: ["Tooltip"] }),
                class: ["wui-tooltip__content", attrs.class],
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

/** An arrow on the edge that faces the trigger, pointing at its middle. */
export const TooltipArrow = /* @__PURE__ */ defineComponent({
  name: "WuiTooltipArrow",
  inheritAttrs: false,
  props: {
    /** Its size, in pixels. */
    size: { type: Number, default: 8 },
  },
  setup(props, { attrs }) {
    const root = TooltipContext.use("TooltipArrow");
    return () => {
      const controller = root.read();
      return h("span", {
        ...partProps(controller.getArrowProps(), { ...attrs, "data-arrow-size": props.size }),
        class: ["wui-tooltip__arrow", attrs.class],
      });
    };
  },
});
