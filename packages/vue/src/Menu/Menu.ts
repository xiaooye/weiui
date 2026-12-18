// Generated from packages/core/src/blueprint/components/menu.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 6a0be0ad943a77ee
import {
  createMenuController,
  formatShortcut,
  isShortcutDefinition,
  layerSupport,
  type MenuController,
} from "@weiui/core";
import {
  defineComponent,
  h,
  onMounted,
  type PropType,
  type Ref,
  ref,
  type SlotsType,
  Teleport,
  useId,
  type VNode,
} from "vue";
import { createContext } from "../binding/context";
import { glyph } from "../binding/glyphs";
import { tabFrom, useFocusFollowsHighlight, useFocusMoves, useOutsidePress } from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";
import { asChild, createItemIndex } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const MenuContext = createContext<
  BindingOf<MenuController> & {
    readonly trigger: Ref<HTMLElement | null>;
    readonly side: () => "top" | "bottom" | "start" | "end" | "left" | "right";
    readonly align: () => "start" | "center" | "end";
    readonly offset: () => number;
  }
>("Menu");

const MenuGroupContext = createContext<{ readonly key: string }>("MenuGroup");

/** An item's place among MenuContent's items, which Core's keys walk. */
const MenuContentItems = createItemIndex("MenuContent");

export const Menu = defineComponent({
  name: "WuiMenu",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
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
      default: "bottom",
    },
    /** Where it lines up along that side. */
    align: { type: String as PropType<"start" | "center" | "end">, default: "start" },
    /** The gap between the trigger and it, in pixels. */
    offset: { type: Number, default: 4 },
  },
  emits: { "update:open": (_value: boolean) => true },
  slots: Object as SlotsType<{ default?: (scope: { open: boolean }) => VNode[] }>,
  setup(props, { emit, slots }) {
    const generatedId = useId();
    const trigger = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createMenuController({
        id: props.id ?? generatedId,
        open: () => props.open,
        defaultOpen: props.defaultOpen,
        onOpenChange: (value) => emit("update:open", value),
        highlightOnOpen: "first",
        triggerAction: "open",
        closedContent: "unmounted",
      }),
    );
    MenuContext.provide({
      ...binding,
      trigger,
      side: () => props.side,
      align: () => props.align,
      offset: () => props.offset,
    });
    return () => {
      const controller = binding.read();
      return slots.default?.({ open: controller.isOpen() });
    };
  },
});

export const MenuTrigger = defineComponent({
  name: "WuiMenuTrigger",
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
    const root = MenuContext.use("MenuTrigger");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getTriggerProps(), attrs),
            ref: root.trigger,
            class: ["wui-menu__trigger", attrs.class],
          })
        : h(
            "button",
            {
              ...partProps(controller.getTriggerProps(), attrs),
              ref: root.trigger,
              class: ["wui-menu__trigger", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

export const MenuContent = defineComponent({
  name: "WuiMenuContent",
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
    const root = MenuContext.use("MenuContent");
    const content = ref<HTMLElement | null>(null);
    useOutsidePress(
      () => [content.value],
      root.controller,
      () => root.read().isOpen(),
    );
    useFocusFollowsHighlight(
      () => root.read().isOpen(),
      () => content.value,
      "menu",
      () => root.state.value,
    );
    useFocusMoves({
      open: () => root.read().isOpen(),
      content: () => content.value,
      enter: false,
      back: () => root.trigger.value,
      onlyWhenLost: true,
      layer: () => ({
        anchor: root.trigger.value,
        side: root.side(),
        align: root.align(),
        offset: root.offset(),
      }),
    });
    // The top layer, known once on the page: the server, and hydration, render the fallback.
    const native = ref(false);
    onMounted(() => {
      const support = layerSupport(document);
      native.value = support.popover;
    });
    return () => {
      const controller = root.read();
      const { nodes, items } = MenuContentItems.number(
        slots.default?.(),
        [MenuItem, MenuCheckboxItem, MenuRadioItem],
        [],
        [MenuGroup],
      );
      controller.setItems(items);
      const open = controller.isOpen()
        ? [
            props.asChild
              ? asChild(nodes, {
                  ...partProps(
                    controller.getContentProps(),
                    withListener(
                      attrs,
                      "onKeydown",
                      tabFrom(() => root.trigger.value),
                    ),
                  ),
                  ref: content,
                  class: ["wui-menu__content", attrs.class],
                })
              : h(
                  "div",
                  {
                    ...partProps(
                      controller.getContentProps(),
                      withListener(
                        attrs,
                        "onKeydown",
                        tabFrom(() => root.trigger.value),
                      ),
                    ),
                    ref: content,
                    class: ["wui-menu__content", attrs.class],
                  },
                  nodes,
                ),
          ]
        : [];
      return h(Teleport, { to: props.to, disabled: props.inline || native.value }, open);
    };
  },
});

export const MenuItem = defineComponent({
  name: "WuiMenuItem",
  inheritAttrs: false,
  props: {
    /** Out of reach: the arrows pass over it, and it cannot be chosen. */
    disabled: Boolean,
    /**
     * A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other
     * text as it is.
     */
    shortcut: String,
  },
  emits: { select: () => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useWeiUI();
    const root = MenuContext.use("MenuItem");
    const index = MenuContentItems.use("MenuItem");
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(
            controller.getItemProps(index(), {
              disabled: props.disabled,
              onSelect: () => emit("select"),
            }),
            attrs,
          ),
          class: ["wui-menu__item", attrs.class],
        },
        [
          props.shortcut !== undefined
            ? [
                h("span", { class: "wui-menu__label" }, slots.default?.()),
                props.shortcut !== undefined
                  ? h("span", { class: "wui-menu__shortcut" }, [
                      isShortcutDefinition(props.shortcut)
                        ? [
                            h(
                              "span",
                              { "aria-hidden": "true" },
                              formatShortcut(
                                props.shortcut,
                                env.platform(),
                                env.strings("kbd"),
                                env.format(),
                              )?.text,
                            ),
                            h(
                              "span",
                              { class: "wui-sr-only" },
                              formatShortcut(
                                props.shortcut,
                                env.platform(),
                                env.strings("kbd"),
                                env.format(),
                              )?.label,
                            ),
                          ]
                        : props.shortcut,
                    ])
                  : null,
              ]
            : slots.default?.(),
        ],
      );
    };
  },
});

export const MenuCheckboxItem = defineComponent({
  name: "WuiMenuCheckboxItem",
  inheritAttrs: false,
  props: {
    /** Out of reach: the arrows pass over it, and it cannot be chosen. */
    disabled: Boolean,
    /**
     * A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other
     * text as it is.
     */
    shortcut: String,
    /** Whether it is checked. `v-model:checked`. */
    checked: { type: Boolean, default: undefined },
    /** The checked at first, while it holds its own state. */
    defaultChecked: Boolean,
  },
  emits: { "update:checked": (_checked: boolean) => true, select: () => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useWeiUI();
    const root = MenuContext.use("MenuCheckboxItem");
    const index = MenuContentItems.use("MenuCheckboxItem");
    const ownChecked = ref(props.defaultChecked);
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(
            controller.getItemProps(index(), {
              type: "checkbox",
              checked: props.checked ?? ownChecked.value,
              disabled: props.disabled,
              onSelect: () => emit("select"),
              onCheckedChange: (next: boolean) => {
                ownChecked.value = next;
                emit("update:checked", next);
              },
            }),
            attrs,
          ),
          class: ["wui-menu__item", attrs.class],
        },
        [
          h(
            "span",
            {
              ...partProps(controller.getItemIndicatorProps(props.checked ?? ownChecked.value)),
              class: "wui-menu__indicator",
            },
            [(props.checked ?? ownChecked.value) ? glyph("check") : null],
          ),
          props.shortcut !== undefined
            ? [
                h("span", { class: "wui-menu__label" }, slots.default?.()),
                props.shortcut !== undefined
                  ? h("span", { class: "wui-menu__shortcut" }, [
                      isShortcutDefinition(props.shortcut)
                        ? [
                            h(
                              "span",
                              { "aria-hidden": "true" },
                              formatShortcut(
                                props.shortcut,
                                env.platform(),
                                env.strings("kbd"),
                                env.format(),
                              )?.text,
                            ),
                            h(
                              "span",
                              { class: "wui-sr-only" },
                              formatShortcut(
                                props.shortcut,
                                env.platform(),
                                env.strings("kbd"),
                                env.format(),
                              )?.label,
                            ),
                          ]
                        : props.shortcut,
                    ])
                  : null,
              ]
            : slots.default?.(),
        ],
      );
    };
  },
});

/** One choice of several: checked while it is the one chosen. */
export const MenuRadioItem = defineComponent({
  name: "WuiMenuRadioItem",
  inheritAttrs: false,
  props: {
    /** Out of reach: the arrows pass over it, and it cannot be chosen. */
    disabled: Boolean,
    /**
     * A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other
     * text as it is.
     */
    shortcut: String,
    /** The value it stands for. */
    value: { type: String, required: true },
    /** Whether it is the one chosen. */
    checked: Boolean,
  },
  emits: { select: (_value: string) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useWeiUI();
    const root = MenuContext.use("MenuRadioItem");
    const index = MenuContentItems.use("MenuRadioItem");
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(
            controller.getItemProps(index(), {
              type: "radio",
              checked: props.checked,
              disabled: props.disabled,
              onSelect: () => emit("select", props.value),
            }),
            attrs,
          ),
          class: ["wui-menu__item", attrs.class],
        },
        [
          h(
            "span",
            {
              ...partProps(controller.getItemIndicatorProps(props.checked)),
              class: "wui-menu__indicator",
            },
            [props.checked ? "●" : null],
          ),
          h("span", { class: "wui-menu__label" }, slots.default?.()),
          props.shortcut !== undefined
            ? h("span", { class: "wui-menu__shortcut" }, [
                isShortcutDefinition(props.shortcut)
                  ? [
                      h(
                        "span",
                        { "aria-hidden": "true" },
                        formatShortcut(
                          props.shortcut,
                          env.platform(),
                          env.strings("kbd"),
                          env.format(),
                        )?.text,
                      ),
                      h(
                        "span",
                        { class: "wui-sr-only" },
                        formatShortcut(
                          props.shortcut,
                          env.platform(),
                          env.strings("kbd"),
                          env.format(),
                        )?.label,
                      ),
                    ]
                  : props.shortcut,
              ])
            : null,
        ],
      );
    };
  },
});

/** A group of items, labelled by the MenuLabel inside it. */
export const MenuGroup = defineComponent({
  name: "WuiMenuGroup",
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
    const root = MenuContext.use("MenuGroup");
    MenuGroupContext.provide({
      get key() {
        return localKey.value;
      },
    });
    const partId = useId();
    const localKey = ref(partId);
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getGroupProps(localKey.value), attrs),
            class: [attrs.class],
          })
        : h(
            "div",
            { ...partProps(controller.getGroupProps(localKey.value), attrs), class: [attrs.class] },
            slots.default?.(),
          );
    };
  },
});

/**
 * A heading over a group of items: not an item, the keys pass over it. Inside a MenuGroup, it
 * names the group.
 */
export const MenuLabel = defineComponent({
  name: "WuiMenuLabel",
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
    const root = MenuContext.use("MenuLabel");
    const menuGroup = MenuGroupContext.optional();
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getLabelProps(menuGroup?.key), attrs),
            class: [attrs.class],
          })
        : h(
            "div",
            { ...partProps(controller.getLabelProps(menuGroup?.key), attrs), class: [attrs.class] },
            slots.default?.(),
          );
    };
  },
});

export const MenuSeparator = defineComponent({
  name: "WuiMenuSeparator",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const root = MenuContext.use("MenuSeparator");
    return () => {
      const controller = root.read();
      return h("div", {
        ...partProps(controller.getSeparatorProps(), attrs),
        class: ["wui-menu__separator", attrs.class],
      });
    };
  },
});
