// Generated from packages/core/src/blueprint/components/speed-dial.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 08c20579f647fbec
import {
  createSpeedDialController,
  type SpeedDialController,
  type SpeedDialDirection,
  type SpeedDialTriggerMode,
  showOverlay,
  speedDialMenuSide,
} from "@weiui/core";
import {
  defineComponent,
  h,
  type PropType,
  type Ref,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { asChild } from "../binding/as-child";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useOutsidePress, useOverlayLayer } from "../binding/page";
import { partProps } from "../binding/part-props";
import { createItemIndex } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const SpeedDialContext = /* @__PURE__ */ createContext<
  BindingOf<SpeedDialController> & {
    readonly trigger: Ref<HTMLElement | null>;
    readonly direction: () => SpeedDialDirection;
  }
>("SpeedDial");

/** A SpeedDialAction's place among SpeedDialMenu's SpeedDialAction parts. */
const SpeedDialActionPlaces = createItemIndex("SpeedDialMenu");

/** The dial: its trigger, then its menu of the actions in its default slot. */
export const SpeedDial = /* @__PURE__ */ defineComponent({
  name: "WuiSpeedDial",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /** The open at first, while it holds its own state. */
    defaultOpen: Boolean,
    /** The accessible name of the dial and of its menu of actions. */
    label: String,
    direction: { type: String as PropType<SpeedDialDirection>, default: "up" },
    trigger: { type: String as PropType<SpeedDialTriggerMode>, default: "click" },
    /**
     * Milliseconds the dial stays open after the pointer leaves it, when it opens on hover: a
     * grace period for a pointer that strays and comes back.
     */
    closeDelay: { type: Number, default: 200 },
    /**
     * Called when a press lands outside the dial (its trigger and its menu). Call
     * `event.preventDefault()` to keep it open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
  },
  emits: { "update:open": (_value: boolean) => true },
  slots: Object as SlotsType<{ icon?: () => VNode[]; default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const trigger = ref<HTMLElement | null>(null);
    const root = ref<HTMLElement | null>(null);
    ownerHeld("SpeedDial", props, ["open"]);
    const binding = bindController(
      () =>
        createSpeedDialController({
          id: props.id ?? generatedId,
          open: () => props.open,
          defaultOpen: props.defaultOpen,
          onOpenChange: (value) => emit("update:open", value),
          label: () => props.label,
          direction: () => props.direction,
          trigger: () => props.trigger,
          closeDelay: () => props.closeDelay,
          locale: () => env().locale,
          strings: () => env().strings?.speedDial,
        }),
      (controller) => controller.cancelPending(),
    );
    SpeedDialContext.provide({ ...binding, trigger, direction: () => props.direction });
    useOutsidePress(
      () => [root.value],
      binding.controller,
      () => binding.read().isOpen(),
      () => props.onInteractOutside,
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          ref: root,
          class: [
            "wui-speed-dial",
            props.direction !== undefined && `wui-speed-dial--${props.direction}`,
            attrs.class,
          ],
        },
        [
          h(
            "button",
            {
              ...partProps(controller.getTriggerProps()),
              ref: trigger,
              class: "wui-speed-dial__trigger",
            },
            slots.icon?.() ?? "+",
          ),
          h(SpeedDialMenu, null, () => slots.default?.()),
        ],
      );
    };
  },
});

/** The menu of actions, shown while the dial is open; the dial renders it. */
export const SpeedDialMenu = /* @__PURE__ */ defineComponent({
  name: "WuiSpeedDialMenu",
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
    const root = SpeedDialContext.use("SpeedDialMenu");
    const menu = ref<HTMLElement | null>(null);
    useOverlayLayer(
      () => root.read().isOpen(),
      () => menu.value,
      (element: HTMLElement) =>
        showOverlay(element, {
          anchor: root.trigger.value,
          side: speedDialMenuSide(root.direction()),
          align: "center",
          onDismiss: () => root.read().close(),
        }),
    );
    whileOn(
      () => root.read().isOpen(),
      () => root.read().menuShown(menu.value),
    );
    return () => {
      const controller = root.read();
      const { nodes } = SpeedDialActionPlaces.number(slots.default?.(), [SpeedDialAction]);
      if (!controller.isOpen()) return null;
      return ((ownProps) => (props.asChild ? asChild(nodes, ownProps) : h("div", ownProps, nodes)))(
        {
          ...partProps(controller.getMenuProps(), attrs),
          ref: menu,
          ...diagnosed({ overlay: ["SpeedDial"] }),
          class: ["wui-speed-dial__menu", attrs.class],
        },
      );
    };
  },
});

/** An action: a menu item named by its label, its icon in its default slot. */
export const SpeedDialAction = /* @__PURE__ */ defineComponent({
  name: "WuiSpeedDialAction",
  inheritAttrs: false,
  props: {
    /** Its name. */
    label: { type: String, required: true },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = SpeedDialContext.use("SpeedDialAction");
    const index = SpeedDialActionPlaces.use("SpeedDialAction");
    return () => {
      const controller = root.read();
      return h(
        "span",
        { class: "wui-speed-dial__action-wrap" },
        h(
          "button",
          {
            ...partProps(controller.getActionProps(index(), props.label), {
              title: props.label,
              ...attrs,
            }),
            ...diagnosed({ name: "SpeedDialAction", visible: "SpeedDialAction" }),
            class: ["wui-speed-dial__action", attrs.class],
          },
          slots.default?.(),
        ),
      );
    };
  },
});
