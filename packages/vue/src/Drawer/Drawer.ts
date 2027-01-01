// Generated from packages/core/src/blueprint/components/drawer.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated d04cc86ee853b745
import {
  afterExit,
  createDrawerController,
  type DrawerAnchor,
  type DrawerController,
  type DrawerDragFrom,
  type DrawerPlace,
  type DrawerSide,
  type DrawerSnap,
  dialogStrings,
  drawerStrings,
  layerSupport,
  type RoomSize,
  readDirection,
  showOverlay,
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
import { asChild } from "../binding/as-child";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { glyph } from "../binding/glyphs";
import {
  allowsEscape,
  askOnEscape,
  trapFocus,
  useFocusMoves,
  useOutsidePress,
  useSync,
} from "../binding/page";
import { addStyle, partProps, useListens, withListener } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { onRise, whileOn } from "../binding/when";

export const DrawerContext = /* @__PURE__ */ createContext<
  BindingOf<DrawerController> & {
    readonly trigger: Ref<HTMLElement | null>;
    readonly wide: () => DrawerPlace | undefined;
  }
>("Drawer");

/** The classes of DrawerContent's variants, by prop and value. */
const drawerContentVariants = {
  size: { xs: "wui-drawer--xs", sm: "wui-drawer--sm", md: "", lg: "wui-drawer--lg" },
} as const;

export const Drawer = /* @__PURE__ */ defineComponent({
  name: "WuiDrawer",
  inheritAttrs: false,
  props: {
    side: { type: String as PropType<DrawerSide>, default: "right" },
    /**
     * Where it stands instead while the window is wide: `"end"`, a sheet along the side, or
     * `"center"`, a dialog. It is the same drawer: what it holds, its focus and where it is
     * scrolled to stay as the window is made wider or narrower.
     */
    wide: { type: String as PropType<DrawerPlace> },
    /** What it stands by with `wide="anchor"`, whatever opened it. */
    anchor: { type: [Function, Object, String] as PropType<DrawerAnchor | null> },
    /** The side of it a drawer that stands by something is on. */
    anchorSide: { type: String as PropType<"top" | "bottom" | "start" | "end">, default: "bottom" },
    /** Where it lines up along that side. */
    anchorAlign: { type: String as PropType<"start" | "center" | "end">, default: "end" },
    /**
     * Whether Escape, and the phone's own way back, take a drawer that has a way back (`onBack`)
     * one step back rather than close it.
     */
    backOnDismiss: { type: Boolean, default: true },
    /**
     * Whether something in it would be lost, what was typed: a press outside, a swipe, its
     * handle, Escape and the phone's way back then leave it open and tell `onDismissBlocked`. Its
     * close button and its owner close it as ever.
     */
    dirty: { type: [Boolean, Function] as PropType<boolean | (() => boolean)>, default: false },
    /** From which width of the window on it is wide. */
    wideFrom: { type: String as PropType<RoomSize> },
    /**
     * The heights a bottom drawer stops at, each a share of the page's (`0.65`), or `"full"`: up
     * to a strip at the top of the page. It opens at the first.
     */
    snapPoints: { type: Array as PropType<readonly DrawerSnap[]> },
    /**
     * The owner's snap, while it holds one: shown as given, and changes are only reported.
     * `v-model:snap`.
     */
    snap: { type: [Number, String] as PropType<DrawerSnap> },
    /**
     * What a finger pulls it by: `"handle"`, a bottom drawer's handle and the bar of its title
     * alone; `"anywhere"`, whatever in it does not scroll that way as well.
     */
    dragFrom: { type: String as PropType<DrawerDragFrom>, default: "anywhere" },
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
  emits: {
    "update:snap": (_value: DrawerSnap) => true,
    "update:open": (_value: boolean) => true,
    dismissBlocked: () => true,
  },
  slots: Object as SlotsType<{
    default?: (scope: { open: boolean; close: () => void }) => VNode[];
  }>,
  setup(props, { emit, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const trigger = ref<HTMLElement | null>(null);
    ownerHeld("Drawer", props, ["open"]);
    const binding = bindController(() =>
      createDrawerController({
        side: () => props.side,
        wide: () => props.wide,
        anchor: () => props.anchor,
        anchorSide: () => props.anchorSide,
        anchorAlign: () => props.anchorAlign,
        backOnDismiss: () => props.backOnDismiss,
        dirty: () => props.dirty,
        onDismissBlocked: () => emit("dismissBlocked"),
        wideFrom: () => props.wideFrom,
        snapPoints: () => props.snapPoints,
        snap: () => props.snap,
        onSnapChange: (value) => emit("update:snap", value),
        dragFrom: () => props.dragFrom,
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
    DrawerContext.provide({ ...binding, trigger, wide: () => props.wide });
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
        ref: root.trigger,
        ...diagnosed({ name: "DrawerTrigger", visible: "DrawerTrigger" }, props.asChild),
        class: [attrs.class],
      });
    };
  },
});

/**
 * The drawer itself: name it with its `title`, or with `aria-label` or `aria-labelledby`. Its
 * `back` event is that of the button at the start of its bar, which is there where someone
 * listens: for a drawer that shows a next step in place of what it held.
 */
export const DrawerContent = /* @__PURE__ */ defineComponent({
  name: "WuiDrawerContent",
  inheritAttrs: false,
  props: {
    /** What it is about: it names the drawer, and shows in a bar at its top. */
    title: String,
    /** The most lines its `title` takes, the rest cut with an ellipsis. Default: 1. */
    titleLines: Number,
    /**
     * Takes what it holds off the page once it has closed, so that nothing in it goes on.
     * Default: it stays, with its state, for the next time.
     */
    discard: Boolean,
    /**
     * Which step of several it shows, any text: as it changes, a step seen before is scrolled to
     * where it was and a new one to its top, and the focus stays in the drawer. Take one back
     * with its `back` event.
     */
    step: String,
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
     * @remarks How wide it is where it does not cover the window: 13.5, 20, 24 and 32rem at a
     * side or by its trigger, 20, 24, 32 and 48rem in the middle.
     */
    size: { type: String as PropType<"xs" | "sm" | "md" | "lg">, default: undefined },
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
  emits: { back: () => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(supplied, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const fallback = { size: "md" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.DrawerContent?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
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
      () => [content.value, root.trigger.value],
      root.controller,
      () => root.read().isOpen(),
      () => props.onInteractOutside,
    );
    useFocusMoves({
      open: () => known.value && root.read().isOpen(),
      content: () => content.value,
      layer: (element: HTMLElement) =>
        showOverlay(element, {
          anchor: root.read().isAnchored() ? root.read().getAnchor(root.trigger.value) : undefined,
          side: root.read().getAnchorSide(),
          align: root.read().getAnchorAlign(),
          offset: 8,
          modal: root.read().isModal(),
          lockScroll: root.read().isModal(),
          onDismiss: () => {
            if (allowsEscape(props.onEscapeKeyDown)) root.read().dismiss();
          },
        }),
    });
    const localOpened = ref(root.read().isOpen());
    whileOn(
      () => root.wide() !== undefined,
      () => root.read().watchWide(),
    );
    whileOn(
      () => root.read().isOpen(),
      () => root.read().holdSteps(content.value),
    );
    useSync(
      () => props.step,
      () => root.read().showStep(content.value, props.step),
    );
    onRise(
      () => root.read().isOpen(),
      () => {
        localOpened.value = true;
      },
    );
    whileOn(
      () => props.discard && localOpened.value && !root.read().isOpen(),
      () =>
        afterExit(content.value, () => {
          localOpened.value = false;
        }),
    );
    whileOn(
      () => root.read().isOpen() && root.read().getSide() === "bottom",
      () => root.read().holdSheet(content.value),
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
                  : h("dialog", ownProps, [
                      props.title !== undefined || listens("back")
                        ? h(
                            "div",
                            { ...partProps(controller.getBarProps()), class: "wui-drawer__bar" },
                            [
                              listens("back")
                                ? h(
                                    "button",
                                    {
                                      ...partProps(
                                        controller.getBackProps(() => emit("back")),
                                        {
                                          "aria-label": stringsOf(env, "drawer", drawerStrings)
                                            .back,
                                        },
                                      ),
                                      class: "wui-drawer__back",
                                    },
                                    glyph("chevron-left"),
                                  )
                                : null,
                              props.title !== undefined
                                ? h(
                                    "h2",
                                    addStyle(
                                      {
                                        ...partProps(controller.getTitleProps()),
                                        class: [
                                          "wui-drawer__title",
                                          props.titleLines !== undefined &&
                                            "wui-drawer__title--lines",
                                        ],
                                      },
                                      { "--wui-lines": props.titleLines },
                                    ),
                                    props.title,
                                  )
                                : null,
                            ],
                          )
                        : null,
                      slots.default?.(),
                    ]))(
                addStyle(
                  {
                    ...partProps(
                      controller.getContentProps({
                        titled: props.title !== undefined,
                        onBack: listens("back") ? () => emit("back") : undefined,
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
                      controller.getSide() === "center" && "wui-drawer--center",
                      controller.getSide() === "anchor" && "wui-drawer--anchor",
                      drawerContentVariants.size[props.size],
                      attrs.class,
                    ],
                  },
                  {
                    transition: root.state.value.dragOffset === 0 ? undefined : "none",
                    "--wui-drawer-snap": controller.getShares()?.now,
                    "--wui-drawer-low": controller.getShares()?.lowest,
                  },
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

/**
 * The grip at the top of a bottom drawer, wherever in it it is written: a finger pulls the drawer
 * by it, and a press takes it to its next height, or closes one that has a single height.
 */
export const DrawerHandle = /* @__PURE__ */ defineComponent({
  name: "WuiDrawerHandle",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const env = useConfig();
    const root = DrawerContext.use("DrawerHandle");
    return () => {
      const controller = root.read();
      return h("button", {
        ...partProps(controller.getHandleProps(), {
          ...attrs,
          "aria-label": controller.canExpand()
            ? stringsOf(env, "drawer", drawerStrings).expand
            : stringsOf(env, "drawer", drawerStrings).collapse,
        }),
        ...diagnosed({ name: "DrawerHandle", visible: "DrawerHandle" }),
        class: ["wui-drawer__handle", attrs.class],
      });
    };
  },
});

/**
 * The part of a bottom drawer that scrolls: only from its top does a finger pull the drawer down.
 */
export const DrawerBody = /* @__PURE__ */ defineComponent({
  name: "WuiDrawerBody",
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
    const root = DrawerContext.use("DrawerBody");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getBodyProps(), attrs),
        class: ["wui-drawer__body", attrs.class],
      });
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
        class: ["wui-drawer__close", attrs.class],
      });
    };
  },
});
