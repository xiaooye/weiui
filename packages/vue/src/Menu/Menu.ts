// Generated from packages/core/src/blueprint/components/menu.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 06e56540e99f5b06
import {
  afterExit,
  createMenuController,
  drawerStrings,
  formatFor,
  formatShortcut,
  isShortcutDefinition,
  kbdStrings,
  layerSupport,
  type MenuAction,
  type MenuController,
  showOverlay,
} from "@weiui/core";
import {
  defineComponent,
  Fragment,
  h,
  onMounted,
  type PropType,
  type Ref,
  ref,
  type SlotsType,
  Teleport,
  useId,
  type VNode,
  type VNodeChild,
} from "vue";
import { asChild } from "../binding/as-child";
import { stringsOf, useConfig, usePlatform } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld, uniqueValue } from "../binding/diagnostics";
import { glyph } from "../binding/glyphs";
import {
  tabFrom,
  useFocusFollowsHighlight,
  useFocusMoves,
  useOutsidePress,
  useSync,
} from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { createItemIndex } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { onRise, whileOn } from "../binding/when";

export const MenuContext = /* @__PURE__ */ createContext<
  BindingOf<MenuController> & {
    readonly contextTrigger: Ref<HTMLElement | null>;
    readonly trigger: Ref<HTMLElement | null>;
    readonly side: () => "top" | "bottom" | "start" | "end" | "left" | "right";
    readonly align: () => "start" | "center" | "end";
    readonly offset: () => number;
  }
>("Menu");

const MenuGroupContext = /* @__PURE__ */ createContext<{ readonly key: string }>("MenuGroup");

/** The classes of MenuItem's variants, by prop and value. */
const menuItemVariants = {
  color: { default: "", destructive: "wui-menu__item--destructive" },
} as const;

/** An item's place among MenuContent's items, which Core's keys walk. */
const MenuContentItems = createItemIndex("MenuContent");

export const Menu = /* @__PURE__ */ defineComponent({
  name: "WuiMenu",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * How many rows a list of `actions` shows at most: of a longer one the last row is a step
     * that holds the rest. Those that delete something stand last then.
     */
    moreAfter: Number,
    /** What it offers, as data, in place of items written in it. */
    actions: { type: Array as PropType<readonly MenuAction<VNodeChild>[]> },
    /** The step it is at, for an owner that holds it: the ids gone into, outermost first. */
    step: { type: Array as PropType<readonly string[]> },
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
  emits: {
    "update:open": (_value: boolean) => true,
    action: (_action: MenuAction) => true,
    stepChange: (_step: readonly string[]) => true,
  },
  slots: Object as SlotsType<{ default?: (scope: { open: boolean }) => VNode[] }>,
  setup(props, { emit, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const contextTrigger = ref<HTMLElement | null>(null);
    const trigger = ref<HTMLElement | null>(null);
    ownerHeld("Menu", props, ["open"]);
    const binding = bindController(
      () =>
        createMenuController({
          id: props.id ?? generatedId,
          moreAfter: () => props.moreAfter,
          actions: () => props.actions,
          onAction: (action: MenuAction) => emit("action", action),
          step: () => props.step,
          onStepChange: (step: readonly string[]) => emit("stepChange", step),
          open: () => props.open,
          defaultOpen: props.defaultOpen,
          onOpenChange: (value) => emit("update:open", value),
          highlightOnOpen: "first",
          triggerAction: "open",
          closedContent: "unmounted",
          locale: () => env().locale,
          strings: () => env().strings?.menu,
        }),
      (controller) => controller.cancelPending(),
    );
    MenuContext.provide({
      ...binding,
      contextTrigger,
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

export const MenuTrigger = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("button", ownProps, slots.default?.()))({
        ...partProps(controller.getTriggerProps(), attrs),
        ref: root.trigger,
        ...diagnosed({ name: "MenuTrigger", visible: "MenuTrigger" }, props.asChild),
        class: ["wui-menu__trigger", attrs.class],
      });
    };
  },
});

/**
 * Opens the menu where it is asked for: a right click, a long press (520 ms), the context menu
 * key or Shift+F10. A text field in it keeps the browser's own menu. Keep a visible MenuTrigger
 * beside it: not everyone can hold a finger down, or knows to.
 */
export const MenuContextTrigger = /* @__PURE__ */ defineComponent({
  name: "WuiMenuContextTrigger",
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
    const root = MenuContext.use("MenuContextTrigger");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getContextTriggerProps(), attrs),
        ref: root.contextTrigger,
        class: ["wui-menu__context-trigger", attrs.class],
      });
    };
  },
});

export const MenuContent = /* @__PURE__ */ defineComponent({
  name: "WuiMenuContent",
  inheritAttrs: false,
  props: {
    /**
     * What it is on a phone (up to 40rem wide, or a touch screen up to 37.5rem high): a popover
     * beside its trigger, or a sheet on the bottom edge that a finger can pull down.
     */
    narrow: { type: String as PropType<"popover" | "sheet">, default: "popover" },
    /**
     * What it is about, the entry it belongs to: it names the menu, and shows at the top of the
     * sheet.
     */
    title: String,
    /**
     * Shows its `title` whole, on several lines, and beside its trigger as well: for a name one
     * line cannot hold.
     */
    wholeTitle: Boolean,
    /**
     * Called when a press lands outside the menu content, its trigger's included. Call
     * `event.preventDefault()` to keep it open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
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
    const env = useConfig();
    const root = MenuContext.use("MenuContent");
    const content = ref<HTMLElement | null>(null);
    const sheet = ref<HTMLElement | null>(null);
    // The top layer, known once on the page: the server, and hydration, render the content where it is written.
    const native = ref(false);
    const known = ref(false);
    onMounted(() => {
      const support = layerSupport(document);
      native.value = support.popover;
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
      enter: false,
      back: () => (root.read().openedFromContext() ? undefined : root.trigger.value),
      onlyWhenLost: true,
      layer: (element: HTMLElement) =>
        showOverlay(element, {
          anchor: root.read().openedFromContext() ? root.contextTrigger.value : root.trigger.value,
          side: root.side(),
          align: root.align(),
          offset: root.offset(),
          onDismiss: () => root.read().close(),
        }),
    });
    useFocusFollowsHighlight(
      () => known.value && root.read().isOpen(),
      () => content.value,
      "menu",
      () => root.state.value,
    );
    const localOpened = ref(root.read().isOpen());
    onRise(
      () => root.read().isOpen(),
      () => {
        localOpened.value = true;
      },
    );
    onRise(
      () => root.read().isOpen(),
      () => {
        root.read().startOver();
      },
    );
    useSync(
      () => root.read().getStepKey(),
      () => root.read().enterStep(content.value),
    );
    whileOn(
      () => localOpened.value && !root.read().isOpen() && !(props.narrow === "sheet"),
      () =>
        afterExit(content.value, () => {
          localOpened.value = false;
        }),
    );
    whileOn(
      () => root.read().isOpen() && props.narrow === "sheet",
      () => root.read().holdSheet(sheet.value),
    );
    return () => {
      const controller = root.read();
      const { nodes, items } = MenuContentItems.number(
        slots.default?.(),
        [MenuItem, MenuCheckboxItem, MenuRadioItem],
        [],
        [MenuGroup],
      );
      controller.setItems(items);
      const open =
        controller.isOpen() || localOpened.value
          ? [
              ((ownProps) =>
                props.asChild
                  ? asChild(nodes, ownProps)
                  : h("div", ownProps, [
                      props.narrow === "sheet"
                        ? h(
                            "div",
                            {
                              ...partProps(controller.getSheetProps()),
                              ref: sheet,
                              class: "wui-menu__sheet",
                            },
                            [
                              h("span", { "aria-hidden": "true", class: "wui-menu__grip" }),
                              props.title !== undefined
                                ? h(
                                    "div",
                                    {
                                      ...partProps(controller.getTitleProps()),
                                      class: [
                                        "wui-menu__title",
                                        props.wholeTitle && "wui-menu__title--whole",
                                      ],
                                    },
                                    props.title,
                                  )
                                : null,
                              controller.getActionRows().map((row) =>
                                h(Fragment, { key: row?.key }, [
                                  row?.parted
                                    ? h("div", {
                                        ...partProps(controller.getSeparatorProps()),
                                        class: "wui-menu__separator",
                                      })
                                    : null,
                                  row?.kind === "back"
                                    ? h(
                                        "div",
                                        {
                                          ...partProps(controller.getActionRowProps(row)),
                                          class: ["wui-menu__item", "wui-menu__back"],
                                        },
                                        [
                                          h(
                                            "span",
                                            {
                                              ...partProps(controller.getItemIconProps()),
                                              class: "wui-menu__icon",
                                            },
                                            glyph("chevron-left"),
                                          ),
                                          h(
                                            "span",
                                            { class: "wui-sr-only" },
                                            stringsOf(env, "drawer", drawerStrings).back,
                                          ),
                                          h("span", { class: "wui-menu__label" }, row?.label),
                                        ],
                                      )
                                    : null,
                                  row?.kind === "loading"
                                    ? h(
                                        "div",
                                        { role: "status", class: "wui-menu__loading" },
                                        row?.label,
                                      )
                                    : null,
                                  row?.kind === "link"
                                    ? h(
                                        "a",
                                        {
                                          ...partProps(controller.getActionRowProps(row)),
                                          class: [
                                            "wui-menu__item",
                                            row?.action?.color === "destructive" &&
                                              "wui-menu__item--destructive",
                                          ],
                                        },
                                        [
                                          row?.action?.checked !== undefined
                                            ? h(
                                                "span",
                                                {
                                                  ...partProps(
                                                    controller.getItemIndicatorProps(
                                                      row?.action?.checked,
                                                    ),
                                                  ),
                                                  class: "wui-menu__indicator",
                                                },
                                                [row?.action?.checked ? glyph("check") : null],
                                              )
                                            : null,
                                          row?.action?.icon !== undefined
                                            ? h(
                                                "span",
                                                {
                                                  ...partProps(controller.getItemIconProps()),
                                                  class: "wui-menu__icon",
                                                },
                                                row?.action?.icon,
                                              )
                                            : null,
                                          h("span", { class: "wui-menu__label" }, [
                                            row?.label,
                                            row?.help !== undefined
                                              ? h(
                                                  "span",
                                                  { class: "wui-menu__description" },
                                                  row?.help,
                                                )
                                              : null,
                                          ]),
                                          row?.external
                                            ? h(
                                                "span",
                                                {
                                                  ...partProps(controller.getItemIconProps()),
                                                  class: "wui-menu__next",
                                                },
                                                "↗",
                                              )
                                            : null,
                                        ],
                                      )
                                    : null,
                                  row?.kind === "action"
                                    ? h(
                                        "div",
                                        {
                                          ...partProps(controller.getActionRowProps(row)),
                                          class: [
                                            "wui-menu__item",
                                            row?.action?.color === "destructive" &&
                                              "wui-menu__item--destructive",
                                          ],
                                        },
                                        [
                                          row?.action?.checked !== undefined
                                            ? h(
                                                "span",
                                                {
                                                  ...partProps(
                                                    controller.getItemIndicatorProps(
                                                      row?.action?.checked,
                                                    ),
                                                  ),
                                                  class: "wui-menu__indicator",
                                                },
                                                [row?.action?.checked ? glyph("check") : null],
                                              )
                                            : null,
                                          row?.action?.icon !== undefined
                                            ? h(
                                                "span",
                                                {
                                                  ...partProps(controller.getItemIconProps()),
                                                  class: "wui-menu__icon",
                                                },
                                                row?.action?.icon,
                                              )
                                            : null,
                                          h("span", { class: "wui-menu__label" }, [
                                            row?.label,
                                            row?.help !== undefined
                                              ? h(
                                                  "span",
                                                  { class: "wui-menu__description" },
                                                  row?.help,
                                                )
                                              : null,
                                          ]),
                                          row?.action?.actions !== undefined
                                            ? h(
                                                "span",
                                                {
                                                  ...partProps(controller.getItemIconProps()),
                                                  class: ["wui-menu__icon", "wui-menu__next"],
                                                },
                                                glyph("chevron-left"),
                                              )
                                            : null,
                                        ],
                                      )
                                    : null,
                                ]),
                              ),
                              nodes,
                            ],
                          )
                        : [
                            props.title !== undefined
                              ? h(
                                  "div",
                                  {
                                    ...partProps(controller.getTitleProps()),
                                    class: [
                                      "wui-menu__title",
                                      props.wholeTitle && "wui-menu__title--whole",
                                    ],
                                  },
                                  props.title,
                                )
                              : null,
                            controller.getActionRows().map((row) =>
                              h(Fragment, { key: row?.key }, [
                                row?.parted
                                  ? h("div", {
                                      ...partProps(controller.getSeparatorProps()),
                                      class: "wui-menu__separator",
                                    })
                                  : null,
                                row?.kind === "back"
                                  ? h(
                                      "div",
                                      {
                                        ...partProps(controller.getActionRowProps(row)),
                                        class: ["wui-menu__item", "wui-menu__back"],
                                      },
                                      [
                                        h(
                                          "span",
                                          {
                                            ...partProps(controller.getItemIconProps()),
                                            class: "wui-menu__icon",
                                          },
                                          glyph("chevron-left"),
                                        ),
                                        h(
                                          "span",
                                          { class: "wui-sr-only" },
                                          stringsOf(env, "drawer", drawerStrings).back,
                                        ),
                                        h("span", { class: "wui-menu__label" }, row?.label),
                                      ],
                                    )
                                  : null,
                                row?.kind === "loading"
                                  ? h(
                                      "div",
                                      { role: "status", class: "wui-menu__loading" },
                                      row?.label,
                                    )
                                  : null,
                                row?.kind === "link"
                                  ? h(
                                      "a",
                                      {
                                        ...partProps(controller.getActionRowProps(row)),
                                        class: [
                                          "wui-menu__item",
                                          row?.action?.color === "destructive" &&
                                            "wui-menu__item--destructive",
                                        ],
                                      },
                                      [
                                        row?.action?.checked !== undefined
                                          ? h(
                                              "span",
                                              {
                                                ...partProps(
                                                  controller.getItemIndicatorProps(
                                                    row?.action?.checked,
                                                  ),
                                                ),
                                                class: "wui-menu__indicator",
                                              },
                                              [row?.action?.checked ? glyph("check") : null],
                                            )
                                          : null,
                                        row?.action?.icon !== undefined
                                          ? h(
                                              "span",
                                              {
                                                ...partProps(controller.getItemIconProps()),
                                                class: "wui-menu__icon",
                                              },
                                              row?.action?.icon,
                                            )
                                          : null,
                                        h("span", { class: "wui-menu__label" }, [
                                          row?.label,
                                          row?.help !== undefined
                                            ? h(
                                                "span",
                                                { class: "wui-menu__description" },
                                                row?.help,
                                              )
                                            : null,
                                        ]),
                                        row?.external
                                          ? h(
                                              "span",
                                              {
                                                ...partProps(controller.getItemIconProps()),
                                                class: "wui-menu__next",
                                              },
                                              "↗",
                                            )
                                          : null,
                                      ],
                                    )
                                  : null,
                                row?.kind === "action"
                                  ? h(
                                      "div",
                                      {
                                        ...partProps(controller.getActionRowProps(row)),
                                        class: [
                                          "wui-menu__item",
                                          row?.action?.color === "destructive" &&
                                            "wui-menu__item--destructive",
                                        ],
                                      },
                                      [
                                        row?.action?.checked !== undefined
                                          ? h(
                                              "span",
                                              {
                                                ...partProps(
                                                  controller.getItemIndicatorProps(
                                                    row?.action?.checked,
                                                  ),
                                                ),
                                                class: "wui-menu__indicator",
                                              },
                                              [row?.action?.checked ? glyph("check") : null],
                                            )
                                          : null,
                                        row?.action?.icon !== undefined
                                          ? h(
                                              "span",
                                              {
                                                ...partProps(controller.getItemIconProps()),
                                                class: "wui-menu__icon",
                                              },
                                              row?.action?.icon,
                                            )
                                          : null,
                                        h("span", { class: "wui-menu__label" }, [
                                          row?.label,
                                          row?.help !== undefined
                                            ? h(
                                                "span",
                                                { class: "wui-menu__description" },
                                                row?.help,
                                              )
                                            : null,
                                        ]),
                                        row?.action?.actions !== undefined
                                          ? h(
                                              "span",
                                              {
                                                ...partProps(controller.getItemIconProps()),
                                                class: ["wui-menu__icon", "wui-menu__next"],
                                              },
                                              glyph("chevron-left"),
                                            )
                                          : null,
                                      ],
                                    )
                                  : null,
                              ]),
                            ),
                            nodes,
                          ],
                    ]))({
                ...partProps(
                  controller.getContentProps({ titled: props.title !== undefined }),
                  withListener(
                    { ...attrs, "data-narrow": props.narrow === "sheet" ? "sheet" : undefined },
                    "onKeydown",
                    tabFrom(() =>
                      root.read().openedFromContext() ? undefined : root.trigger.value,
                    ),
                  ),
                ),
                ref: content,
                ...diagnosed({ overlay: ["Menu"] }),
                class: ["wui-menu__content", attrs.class],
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

export const MenuItem = /* @__PURE__ */ defineComponent({
  name: "WuiMenuItem",
  inheritAttrs: false,
  props: {
    /** Out of reach: the arrows pass over it, and it cannot be chosen. */
    disabled: Boolean,
    /**
     * Not possible for now, yet reached and chosen as ever: it is drawn faintly and says
     * `aria-disabled`, and choosing it can tell why.
     */
    dim: Boolean,
    /** A line of fainter text under its label. */
    description: String,
    /**
     * Whether choosing it closes the menu. Off, the menu stays, for several choices in a row or a
     * next step in the same menu.
     */
    closeOnSelect: { type: Boolean, default: true },
    /**
     * A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other
     * text as it is.
     */
    shortcut: String,
    /** @remarks What choosing it does: `destructive` for what deletes. */
    color: { type: String as PropType<"default" | "destructive">, default: undefined },
  },
  emits: { select: () => true },
  slots: Object as SlotsType<{ icon?: () => VNode[]; default?: () => VNode[] }>,
  setup(supplied, { attrs, emit, slots }) {
    const env = useConfig();
    const readPlatform = usePlatform();
    const fallback = { color: "default" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.MenuItem?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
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
              dim: props.dim,
              closeOnSelect: props.closeOnSelect,
              onSelect: () => emit("select"),
            }),
            attrs,
          ),
          ...diagnosed({ name: "MenuItem", visible: "MenuItem" }),
          class: ["wui-menu__item", menuItemVariants.color[props.color], attrs.class],
        },
        [
          slots.icon !== undefined
            ? h(
                "span",
                { ...partProps(controller.getItemIconProps()), class: "wui-menu__icon" },
                slots.icon?.(),
              )
            : null,
          slots.icon !== undefined ||
          props.description !== undefined ||
          props.shortcut !== undefined
            ? [
                h("span", { class: "wui-menu__label" }, [
                  slots.default?.(),
                  props.description !== undefined
                    ? h("span", { class: "wui-menu__description" }, props.description)
                    : null,
                ]),
                props.shortcut !== undefined
                  ? h("span", { class: "wui-menu__shortcut" }, [
                      isShortcutDefinition(props.shortcut)
                        ? [
                            h(
                              "span",
                              { "aria-hidden": "true" },
                              formatShortcut(
                                props.shortcut,
                                readPlatform(),
                                stringsOf(env, "kbd", kbdStrings),
                                formatFor(env().locale),
                              )?.text,
                            ),
                            h(
                              "span",
                              { class: "wui-sr-only" },
                              formatShortcut(
                                props.shortcut,
                                readPlatform(),
                                stringsOf(env, "kbd", kbdStrings),
                                formatFor(env().locale),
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

export const MenuCheckboxItem = /* @__PURE__ */ defineComponent({
  name: "WuiMenuCheckboxItem",
  inheritAttrs: false,
  props: {
    /** Out of reach: the arrows pass over it, and it cannot be chosen. */
    disabled: Boolean,
    /**
     * Whether choosing it closes the menu. Off, the menu stays, for several choices in a row or a
     * next step in the same menu.
     */
    closeOnSelect: { type: Boolean, default: true },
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
    const env = useConfig();
    const readPlatform = usePlatform();
    const root = MenuContext.use("MenuCheckboxItem");
    const index = MenuContentItems.use("MenuCheckboxItem");
    ownerHeld("MenuCheckboxItem", props, ["checked"]);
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
              closeOnSelect: props.closeOnSelect,
              onSelect: () => emit("select"),
              onCheckedChange: (next: boolean) => {
                ownChecked.value = next;
                emit("update:checked", next);
              },
            }),
            attrs,
          ),
          ...diagnosed({ name: "MenuCheckboxItem", visible: "MenuCheckboxItem" }),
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
                                readPlatform(),
                                stringsOf(env, "kbd", kbdStrings),
                                formatFor(env().locale),
                              )?.text,
                            ),
                            h(
                              "span",
                              { class: "wui-sr-only" },
                              formatShortcut(
                                props.shortcut,
                                readPlatform(),
                                stringsOf(env, "kbd", kbdStrings),
                                formatFor(env().locale),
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
export const MenuRadioItem = /* @__PURE__ */ defineComponent({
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
    /**
     * Whether choosing it closes the menu. Off, the menu stays, for several choices in a row or a
     * next step in the same menu.
     */
    closeOnSelect: { type: Boolean, default: true },
  },
  emits: { select: (_value: string) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const readPlatform = usePlatform();
    const root = MenuContext.use("MenuRadioItem");
    uniqueValue(root, "Menu", "MenuRadioItem", () => props.value);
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
              closeOnSelect: props.closeOnSelect,
              onSelect: () => emit("select", props.value),
            }),
            attrs,
          ),
          ...diagnosed({ name: "MenuRadioItem", visible: "MenuRadioItem" }),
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
                          readPlatform(),
                          stringsOf(env, "kbd", kbdStrings),
                          formatFor(env().locale),
                        )?.text,
                      ),
                      h(
                        "span",
                        { class: "wui-sr-only" },
                        formatShortcut(
                          props.shortcut,
                          readPlatform(),
                          stringsOf(env, "kbd", kbdStrings),
                          formatFor(env().locale),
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
export const MenuGroup = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getGroupProps(localKey.value), attrs),
        class: [attrs.class],
      });
    };
  },
});

/**
 * A heading over a group of items: not an item, the keys pass over it. Inside a MenuGroup, it
 * names the group.
 */
export const MenuLabel = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getLabelProps(menuGroup?.key), attrs),
        class: [attrs.class],
      });
    };
  },
});

export const MenuSeparator = /* @__PURE__ */ defineComponent({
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
