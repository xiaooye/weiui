// Generated from packages/core/src/blueprint/components/app-shell.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 625a66332201c694
import {
  type AppShellBreakpoints,
  type AppShellController,
  type AppShellDockPull,
  type AppShellLayout,
  type AppShellWidths,
  appShellStrings,
  createAppShellController,
  isExternalHref,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { glyph } from "../binding/glyphs";
import { useSync } from "../binding/page";
import { partProps, useListens, withListener } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const AppShellContext =
  /* @__PURE__ */ createContext<BindingOf<AppShellController>>("AppShell");

const AppShellIndexContext = /* @__PURE__ */ createContext<{
  readonly presentation: "auto" | "row";
}>("AppShellIndex");

/**
 * Fills the window, and stands its parts in it by its size, from a phone to a wide screen. The
 * page itself does not scroll: its content does.
 */
export const AppShell = /* @__PURE__ */ defineComponent({
  name: "WuiAppShell",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * Puts the navigation, the row at the top and the dock away, for a video, a game, a book: a
     * `full` pane has the whole window then.
     */
    solo: Boolean,
    /** Where one layout ends and the next begins, in pixels; those not given keep their default. */
    breakpoints: { type: Object as PropType<Partial<AppShellBreakpoints>> },
    /** The widths, in pixels, at which `width` changes for those who read it: at no other. */
    widthSteps: { type: Object as PropType<Partial<AppShellWidths<readonly number[]>>> },
    /** How far past its line, in pixels, a layout with more room is taken. */
    hysteresis: { type: Number, default: 24 },
    /**
     * How far, in pixels, the content of a phone is scrolled down before its dock steps aside,
     * and up before it is back: 56 and 14.
     */
    hideOnScroll: { type: Object as PropType<{ down?: number; up?: number }> },
    /** Whether an on-screen keyboard covers the end of the shell, or the shell ends above it. */
    keyboard: { type: String as PropType<"cover" | "avoid">, default: "cover" },
    /**
     * The words of the link to the content, the first stop of the Tab key. Default: "Skip to
     * content".
     */
    skipLabel: String,
    /** Called with the layout as it becomes another one. */
    onLayoutChange: { type: Function as PropType<(layout: AppShellLayout) => void> },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const element = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createAppShellController({
        id: props.id ?? generatedId,
        solo: () => props.solo,
        breakpoints: () => props.breakpoints,
        widthSteps: () => props.widthSteps,
        hysteresis: () => props.hysteresis,
        hideOnScroll: () => props.hideOnScroll,
        keyboard: () => props.keyboard,
        skipLabel: () => props.skipLabel,
        get onLayoutChange() {
          return props.onLayoutChange;
        },
        locale: () => env().locale,
        strings: () => env().strings?.appShell,
      }),
    );
    AppShellContext.provide(binding);
    whileOn(
      () => true,
      () => binding.read().connect(element.value),
    );
    useSync(
      () => binding.read().getRules(),
      () => binding.read().refresh(),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          ref: element,
          class: ["wui-app-shell", attrs.class],
        },
        [
          h(
            "a",
            { ...partProps(controller.getSkipProps()), class: "wui-app-shell__skip" },
            controller.getSkipLabel(),
          ),
          slots.default?.(),
        ],
      );
    };
  },
});

/**
 * The navigation of the application: a rail beside the content, with its words beside the icons
 * on a wide screen, or the bottom row of a phone's dock.
 */
export const AppShellNav = /* @__PURE__ */ defineComponent({
  name: "WuiAppShellNav",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[]; pinned?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = AppShellContext.use("AppShellNav");
    const nav = ref<HTMLElement | null>(null);
    whileOn(
      () => true,
      () => root.read().placeNav(nav.value),
    );
    return () => {
      const controller = root.read();
      return h(
        "nav",
        {
          ...partProps(controller.getNavProps(), attrs),
          ref: nav,
          class: ["wui-app-shell__nav", attrs.class],
        },
        [
          h(
            "div",
            { ...partProps(controller.getNavItemsProps()), class: "wui-app-shell__nav-items" },
            slots.default?.(),
          ),
          slots.pinned !== undefined
            ? h(
                "div",
                {
                  ...partProps(controller.getNavPinnedProps()),
                  class: "wui-app-shell__nav-pinned",
                },
                slots.pinned?.(),
              )
            : null,
        ],
      );
    };
  },
});

/**
 * One place of the application, a link (`href`) or a button (`onSelect`): in AppShellNav, or one
 * action in AppShellActions. Its `icon`, or in a rail a `picture` over its name: what plays, who
 * is here.
 */
export const AppShellNavItem = /* @__PURE__ */ defineComponent({
  name: "WuiAppShellNavItem",
  inheritAttrs: false,
  props: {
    /** What `onSelect` and `folded` call it. Default: its `label`. */
    value: String,
    /** Its name, always in sight. */
    label: { type: String, required: true },
    /**
     * A few words more, at the end of a wide rail; elsewhere only a screen reader reads them. Say
     * here what its dot means.
     */
    note: String,
    /** How many are waiting, after its name: 99+ past 99, nothing for 0. */
    badge: Number,
    /** Whether its icon has a dot: something is new. */
    dot: Boolean,
    /**
     * Where it leads: it is a link then. One that leads off the site opens in a new tab, and says
     * so with an arrow after its name.
     */
    href: String,
    /** Whether it is where the reader is. */
    current: Boolean,
    /** Whether a group begins with it, in a rail. */
    separated: Boolean,
  },
  emits: { select: (_value: string) => true },
  slots: Object as SlotsType<{ picture?: () => VNode[]; icon?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const root = AppShellContext.use("AppShellNavItem");
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(controller.getNavItemProps({ value: props.value ?? props.label }), attrs),
          class: [
            "wui-app-shell__nav-item",
            props.separated && "wui-app-shell__nav-item--separated",
            slots.picture !== undefined && "wui-app-shell__nav-item--picture",
            attrs.class,
          ],
        },
        [
          props.href !== undefined
            ? h(
                "a",
                {
                  ...partProps(
                    controller.getNavLinkProps({
                      href: props.href,
                      current: props.current,
                      onSelect: listens("select")
                        ? () => emit("select", props.value ?? props.label)
                        : undefined,
                    }),
                  ),
                  class: "wui-app-shell__nav-link",
                },
                [
                  slots.picture !== undefined
                    ? h("span", { "aria-hidden": "true", class: "wui-app-shell__nav-picture" }, [
                        slots.picture?.(),
                        props.dot ? h("span", { class: "wui-app-shell__nav-dot" }) : null,
                      ])
                    : h("span", { "aria-hidden": "true", class: "wui-app-shell__nav-icon" }, [
                        slots.icon?.(),
                        props.dot ? h("span", { class: "wui-app-shell__nav-dot" }) : null,
                      ]),
                  h("span", { class: "wui-app-shell__nav-label" }, [
                    h("span", { class: "wui-app-shell__nav-name" }, props.label),
                    controller.getBadge(props.badge) !== undefined
                      ? [
                          " ",
                          h(
                            "span",
                            { class: "wui-app-shell__nav-badge" },
                            controller.getBadge(props.badge),
                          ),
                        ]
                      : null,
                    isExternalHref(props.href)
                      ? h("span", { "aria-hidden": "true", class: "wui-app-shell__nav-away" }, "↗")
                      : null,
                  ]),
                  props.note !== undefined
                    ? h("span", { class: "wui-app-shell__nav-note" }, props.note)
                    : null,
                ],
              )
            : h(
                "button",
                {
                  ...partProps(
                    controller.getNavLinkProps({
                      href: props.href,
                      current: props.current,
                      onSelect: listens("select")
                        ? () => emit("select", props.value ?? props.label)
                        : undefined,
                    }),
                  ),
                  class: "wui-app-shell__nav-link",
                },
                [
                  slots.picture !== undefined
                    ? h("span", { "aria-hidden": "true", class: "wui-app-shell__nav-picture" }, [
                        slots.picture?.(),
                        props.dot ? h("span", { class: "wui-app-shell__nav-dot" }) : null,
                      ])
                    : h("span", { "aria-hidden": "true", class: "wui-app-shell__nav-icon" }, [
                        slots.icon?.(),
                        props.dot ? h("span", { class: "wui-app-shell__nav-dot" }) : null,
                      ]),
                  h("span", { class: "wui-app-shell__nav-label" }, [
                    h("span", { class: "wui-app-shell__nav-name" }, props.label),
                    controller.getBadge(props.badge) !== undefined
                      ? [
                          " ",
                          h(
                            "span",
                            { class: "wui-app-shell__nav-badge" },
                            controller.getBadge(props.badge),
                          ),
                        ]
                      : null,
                    isExternalHref(props.href)
                      ? h("span", { "aria-hidden": "true", class: "wui-app-shell__nav-away" }, "↗")
                      : null,
                  ]),
                  props.note !== undefined
                    ? h("span", { class: "wui-app-shell__nav-note" }, props.note)
                    : null,
                ],
              ),
        ],
      );
    };
  },
});

/**
 * The row over everything but the navigation. A phone has none: a page there draws its own, which
 * scrolls with it.
 */
export const AppShellBar = /* @__PURE__ */ defineComponent({
  name: "WuiAppShellBar",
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
    const root = AppShellContext.use("AppShellBar");
    const bar = ref<HTMLElement | null>(null);
    whileOn(
      () => true,
      () => root.read().placeBar(bar.value),
    );
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("header", ownProps, slots.default?.()))({
        ...partProps(controller.getBarProps(), attrs),
        ref: bar,
        class: ["wui-app-shell__bar", attrs.class],
      });
    };
  },
});

/**
 * The places of a page, such as its sources: a column beside the content, or one row over it. On
 * a phone the row is written in the content, under the title of the page (in AppShellMain): it
 * stays at the top as the page goes on, and steps aside with the dock. The current one is kept in
 * view.
 */
export const AppShellIndex = /* @__PURE__ */ defineComponent({
  name: "WuiAppShellIndex",
  inheritAttrs: false,
  props: {
    /**
     * `auto` is a column where the window has room for one, and a row elsewhere; `row` is a row
     * in every window. A phone has a row either way.
     */
    presentation: { type: String as PropType<"auto" | "row">, default: "auto" },
    /** The name of the button that shows them all. Default: "Show all". */
    expandLabel: String,
  },
  emits: { expand: () => true },
  slots: Object as SlotsType<{ default?: () => VNode[]; end?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const root = AppShellContext.use("AppShellIndex");
    const index = ref<HTMLElement | null>(null);
    AppShellIndexContext.provide(props);
    useSync(
      () => props.presentation,
      () => root.read().placeIndex(index.value, props.presentation),
    );
    return () => {
      const controller = root.read();
      return h(
        "nav",
        {
          ...partProps(controller.getIndexProps(props.presentation), attrs),
          ref: index,
          class: ["wui-app-shell__index", attrs.class],
        },
        [
          h(
            "div",
            { ...partProps(controller.getIndexListProps()), class: "wui-app-shell__index-list" },
            slots.default?.(),
          ),
          listens("expand")
            ? h(
                "button",
                {
                  ...partProps(
                    controller.getIndexExpandProps(props.expandLabel),
                    withListener({}, "onClick", (event: Event) => {
                      if (event.defaultPrevented) return;
                      emit("expand");
                    }),
                  ),
                  class: "wui-app-shell__index-expand",
                },
                glyph("chevron-up"),
              )
            : null,
          slots.end !== undefined
            ? h(
                "div",
                { ...partProps(controller.getIndexEndProps()), class: "wui-app-shell__index-end" },
                slots.end?.(),
              )
            : null,
        ],
      );
    };
  },
});

/** Some of the places under one name, which shows in a column. */
export const AppShellIndexGroup = /* @__PURE__ */ defineComponent({
  name: "WuiAppShellIndexGroup",
  inheritAttrs: false,
  props: {
    /** The name of the group. */
    label: String,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = AppShellContext.use("AppShellIndexGroup");
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(controller.getIndexGroupProps(props.label), attrs),
          class: ["wui-app-shell__index-group", attrs.class],
        },
        [
          props.label !== undefined
            ? h(
                "div",
                { "aria-hidden": "true", class: "wui-app-shell__index-group-label" },
                props.label,
              )
            : null,
          slots.default?.(),
        ],
      );
    };
  },
});

/** One place of the page: a button. */
export const AppShellIndexItem = /* @__PURE__ */ defineComponent({
  name: "WuiAppShellIndexItem",
  inheritAttrs: false,
  props: {
    /** What `onSelect` calls it. Default: its `label`. */
    value: String,
    /** Its name. */
    label: { type: String, required: true },
    /** Smaller words under its name in a column, and after it in a row. */
    note: String,
    /** A word or a number after its name. */
    tail: String,
    /**
     * What is to be done about it (“Sign in”), in place of `tail`: a button of its own in a
     * column, plain words in a row.
     */
    action: String,
    /** Whether it is the one that shows. */
    current: Boolean,
  },
  emits: { select: (_value: string) => true, action: (_value: string) => true },
  slots: Object as SlotsType<{ icon?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const root = AppShellContext.use("AppShellIndexItem");
    const appShellIndex = AppShellIndexContext.use("AppShellIndexItem");
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(controller.getIndexItemProps({ value: props.value ?? props.label }), attrs),
          class: [
            "wui-app-shell__index-item",
            props.current && "wui-app-shell__index-item--current",
            attrs.class,
          ],
        },
        [
          h(
            "button",
            {
              ...partProps(
                controller.getIndexButtonProps({
                  current: props.current,
                  onSelect: listens("select")
                    ? () => emit("select", props.value ?? props.label)
                    : undefined,
                }),
              ),
              class: "wui-app-shell__index-button",
            },
            [
              slots.icon !== undefined
                ? h(
                    "span",
                    { "aria-hidden": "true", class: "wui-app-shell__index-icon" },
                    slots.icon?.(),
                  )
                : null,
              h("span", { class: "wui-app-shell__index-label" }, [
                props.label,
                props.note !== undefined
                  ? [" ", h("span", { class: "wui-app-shell__index-note" }, props.note)]
                  : null,
              ]),
              props.tail !== undefined || props.action !== undefined
                ? [
                    !(
                      props.action !== undefined &&
                      controller.getIndexForm(appShellIndex.presentation) === "column"
                    )
                      ? [
                          " ",
                          h(
                            "span",
                            { class: "wui-app-shell__index-tail" },
                            props.action ?? props.tail,
                          ),
                        ]
                      : null,
                  ]
                : null,
            ],
          ),
          props.action !== undefined &&
          controller.getIndexForm(appShellIndex.presentation) === "column"
            ? h(
                "button",
                {
                  ...partProps(
                    controller.getIndexActionProps(),
                    withListener({}, "onClick", (event: Event) => {
                      if (event.defaultPrevented) return;
                      emit("action", props.value ?? props.label);
                    }),
                  ),
                  class: "wui-app-shell__index-action",
                },
                props.action,
              )
            : null,
        ],
      );
    };
  },
});

/**
 * The content. What scrolls in it ends clear of the dock and of a notice, and of the window's
 * safe areas.
 */
export const AppShellMain = /* @__PURE__ */ defineComponent({
  name: "WuiAppShellMain",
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
    const root = AppShellContext.use("AppShellMain");
    const main = ref<HTMLElement | null>(null);
    const partId = useId();
    const localKey = ref(partId);
    whileOn(
      () => true,
      () => root.read().placeMain(main.value),
    );
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("main", ownProps, slots.default?.()))({
        ...partProps(controller.getMainProps(localKey.value), attrs),
        ref: main,
        class: ["wui-app-shell__main", attrs.class],
      });
    };
  },
});

/**
 * What opens beside the content, or over it. It takes the whole content where there is no room
 * for both. Name it with `label`: what it covers is out of reach until it closes. The row at its
 * top holds the way back (`onBack`) and the `bar`; without either there is none.
 */
export const AppShellPane = /* @__PURE__ */ defineComponent({
  name: "WuiAppShellPane",
  inheritAttrs: false,
  props: {
    /** Whether it is open: its owner closes it. */
    open: Boolean,
    /**
     * `read` stands beside a list, which is as narrow as it can be; `look` and `side` lie over
     * the end of the content, wide and narrow, up to the gap between two of its lanes; `stay` is
     * a column that is always there, in a window with room for it; `page` takes the place of the
     * content and leaves the column of its places in reach; `full` lies over all but the
     * navigation and the dock, and on a phone over the dock too: with AppShellActions of its own,
     * a book, its bar and the dock come back over the text as the reader scrolls up.
     */
    kind: {
      type: String as PropType<"read" | "look" | "side" | "stay" | "page" | "full">,
      default: "side",
    },
    /**
     * 2 for one that opens over another; over a `full` one it leaves that one's bar in sight, and
     * the tabs right under it.
     */
    level: { type: Number as PropType<1 | 2>, default: 1 },
    /** What it is called: the title of what it shows. */
    label: { type: String, required: true },
    /** Where its back button leads, in a few characters. Default: "Back". */
    backLabel: String,
    /** What is in it reaches its top and its bottom, with no room kept there: a picture, a game. */
    flush: Boolean,
  },
  emits: { back: () => true },
  slots: Object as SlotsType<{ bar?: () => VNode[]; default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const root = AppShellContext.use("AppShellPane");
    const pane = ref<HTMLElement | null>(null);
    useSync(
      () => [props.open, props.kind, props.level],
      () => root.read().placePane(pane.value, { kind: props.kind, level: props.level }),
    );
    return () => {
      const controller = root.read();
      if (!props.open) return null;
      return h(
        "section",
        {
          ...partProps(
            controller.getPaneProps({ kind: props.kind, level: props.level, label: props.label }),
            attrs,
          ),
          ref: pane,
          class: ["wui-app-shell__pane", props.flush && "wui-app-shell__pane--flush", attrs.class],
        },
        [
          !(props.kind === "stay") && (listens("back") || slots.bar !== undefined)
            ? h(
                "div",
                { ...partProps(controller.getPaneBarProps()), class: "wui-app-shell__pane-bar" },
                [
                  listens("back")
                    ? h(
                        "button",
                        {
                          ...partProps(controller.getPaneBackProps(() => emit("back"))),
                          class: "wui-app-shell__pane-back",
                        },
                        [
                          glyph("chevron-left"),
                          h(
                            "span",
                            { class: "wui-app-shell__pane-back-label" },
                            props.backLabel ?? stringsOf(env, "appShell", appShellStrings).back,
                          ),
                        ],
                      )
                    : null,
                  slots.bar?.(),
                ],
              )
            : null,
          h(
            "div",
            { ...partProps(controller.getPaneBodyProps()), class: "wui-app-shell__pane-body" },
            slots.default?.(),
          ),
        ],
      );
    };
  },
});

/**
 * What stays at the bottom of the window: the player. A phone's lies over its navigation, and all
 * of it steps aside as the reader scrolls down; a finger that pulls it up asks for all of it
 * (`onExpand`), as a button in it should. `onPull` says how that pull goes, for what is to come
 * up with the finger: its `state` (`move`, `release`, `cancel`), its `progress` from 0 to 1,
 * where letting go opens it, and its `distance` in pixels.
 */
export const AppShellDock = /* @__PURE__ */ defineComponent({
  name: "WuiAppShellDock",
  inheritAttrs: false,
  props: {
    /** Whether there is something to play: a phone has no player until then. */
    player: Boolean,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  emits: { expand: () => true, pull: (_detail: AppShellDockPull) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const root = AppShellContext.use("AppShellDock");
    const dock = ref<HTMLElement | null>(null);
    useSync(
      () => props.player,
      () =>
        root.read().placeDock(
          dock.value,
          props.player,
          () => emit("expand"),
          () => emit("pull", root.read().getDockPull()),
        ),
    );
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("section", ownProps, slots.default?.()))({
        ...partProps(controller.getDockProps(props.player), attrs),
        ref: dock,
        class: ["wui-app-shell__dock", attrs.class],
      });
    };
  },
});

/**
 * What can be done with what is open: it takes the place of a phone's navigation while it is on
 * the page, and shows nowhere else. Over a `full` pane it comes and goes with the pane's bar;
 * `showDock()` brings both.
 */
export const AppShellActions = /* @__PURE__ */ defineComponent({
  name: "WuiAppShellActions",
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
    const root = AppShellContext.use("AppShellActions");
    const actions = ref<HTMLElement | null>(null);
    whileOn(
      () => true,
      () => root.read().placeActions(actions.value),
    );
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("section", ownProps, slots.default?.()))({
        ...partProps(controller.getActionsProps(), attrs),
        ref: actions,
        class: ["wui-app-shell__actions", attrs.class],
      });
    };
  },
});
