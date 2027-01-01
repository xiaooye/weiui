// Generated from packages/core/src/blueprint/components/tabs.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated df453f5af4e646e6
import {
  createTabsController,
  keepTabInView,
  type TabsActivationMode,
  type TabsController,
  type TabsOrientation,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld, uniqueValue } from "../binding/diagnostics";
import { partProps, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { whileOn } from "../binding/when";

export const TabsContext = /* @__PURE__ */ createContext<
  BindingOf<TabsController> & {
    readonly variant: () => "segmented" | "plain";
    readonly attrAriaDescribedby: () => string | undefined;
    readonly attrAriaLabel: () => string | undefined;
    readonly attrAriaLabelledby: () => string | undefined;
  }
>("Tabs");

/** The classes of Tabs's variants, by prop and value. */
const tabsVariants = { variant: { segmented: "", plain: "wui-tabs--plain" } } as const;

/** The classes of TabsList's variants, by prop and value. */
const tabsListVariants = { overflow: { wrap: "", scroll: "wui-tabs__list--scroll" } } as const;

export const Tabs = /* @__PURE__ */ defineComponent({
  name: "WuiTabs",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: String,
    /** The value at first, while it holds its own state. */
    defaultValue: String,
    orientation: { type: String as PropType<TabsOrientation>, default: "horizontal" },
    /** Whether the arrow keys wrap from the last tab to the first and back. */
    loop: { type: Boolean, default: true },
    activationMode: { type: String as PropType<TabsActivationMode>, default: "automatic" },
    /** What the tabs show is elsewhere on the page: they name no panel of their own. */
    detached: { type: Boolean, default: false },
    /**
     * @remarks `segmented`: tabs in a tray, the selected one raised. `plain`: words alone, the
     * selected one darker and bolder, with its panel right under them, unpadded and as tall as
     * the space left.
     */
    variant: { type: String as PropType<"segmented" | "plain">, default: undefined },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  emits: { "update:modelValue": (_value: string) => true },
  slots: Object as SlotsType<{ default?: (scope: { value: string }) => VNode[] }>,
  setup(supplied, { attrs, emit, slots }) {
    const env = useConfig();
    const fallback = { variant: "segmented" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.Tabs?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const generatedId = useId();
    ownerHeld("Tabs", props, ["modelValue"]);
    const binding = bindController(() =>
      createTabsController({
        id: props.id ?? generatedId,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        orientation: () => props.orientation,
        loop: () => props.loop,
        activationMode: () => props.activationMode,
        detached: () => props.detached,
      }),
    );
    TabsContext.provide({
      ...binding,
      variant: () => props.variant,
      attrAriaDescribedby: () => attrs["aria-describedby"] as string | undefined,
      attrAriaLabel: () => attrs["aria-label"] as string | undefined,
      attrAriaLabelledby: () => attrs["aria-labelledby"] as string | undefined,
    });
    return () => {
      const controller = binding.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(
              slots.default?.({ value: props.modelValue ?? binding.state.value.value }),
              ownProps,
            )
          : h(
              "div",
              ownProps,
              slots.default?.({ value: props.modelValue ?? binding.state.value.value }),
            ))({
        ...partProps(
          controller.getRootProps(),
          without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
        ),
        class: ["wui-tabs", tabsVariants.variant[props.variant], attrs.class],
      });
    };
  },
});

/** The list of tabs: name it with `aria-label` or `aria-labelledby`, on it or on the tabs. */
export const TabsList = /* @__PURE__ */ defineComponent({
  name: "WuiTabsList",
  inheritAttrs: false,
  props: {
    /**
     * @remarks Tabs that do not fit wrap onto another row, or `scroll` sideways in one: that row
     * fades where there is more, and the selected tab comes into view by itself.
     */
    overflow: { type: String as PropType<"wrap" | "scroll">, default: undefined },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(supplied, { attrs, slots }) {
    const env = useConfig();
    const fallback = { overflow: "wrap" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.TabsList?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const root = TabsContext.use("TabsList");
    const list = ref<HTMLElement | null>(null);
    whileOn(
      () => props.overflow === "scroll",
      () => keepTabInView(list.value),
    );
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getListProps(), {
          "aria-label": (attrs["aria-label"] as string | undefined) ?? root.attrAriaLabel(),
          "aria-labelledby":
            (attrs["aria-labelledby"] as string | undefined) ??
            ((attrs["aria-label"] as string | undefined) !== undefined
              ? undefined
              : root.attrAriaLabelledby()),
          "aria-describedby":
            (attrs["aria-describedby"] as string | undefined) ?? root.attrAriaDescribedby(),
          ...without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
        }),
        ref: list,
        class: [
          "wui-tabs__list",
          root.variant() === "plain" && "wui-tabs__list--plain",
          tabsListVariants.overflow[props.overflow],
          attrs.class,
        ],
      });
    };
  },
});

export const TabsTrigger = /* @__PURE__ */ defineComponent({
  name: "WuiTabsTrigger",
  inheritAttrs: false,
  props: {
    /** `none`: it has no padding of its own, for content that brings its own. */
    padding: { type: String as PropType<"none"> },
    /** The value of the tab, unique in its tabs. */
    value: { type: String, required: true },
    /** @remarks Prevents the tab from receiving focus or being activated. */
    disabled: Boolean,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = TabsContext.use("TabsTrigger");
    uniqueValue(root, "Tabs", "TabsTrigger", () => props.value);
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("button", ownProps, slots.default?.()))({
        ...partProps(controller.getTriggerProps(props.value, props.disabled), attrs),
        ...diagnosed({ name: "TabsTrigger", visible: "TabsTrigger" }, props.asChild),
        class: [
          "wui-tabs__trigger",
          root.variant() === "plain" && "wui-tabs__trigger--plain",
          props.padding === "none" && "wui-p-0",
          attrs.class,
        ],
      });
    };
  },
});

export const TabsContent = /* @__PURE__ */ defineComponent({
  name: "WuiTabsContent",
  inheritAttrs: false,
  props: {
    /** `none`: it has no padding of its own, for content that brings its own. */
    padding: { type: String as PropType<"none"> },
    /** The value of the tab whose panel it is. */
    value: { type: String, required: true },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = TabsContext.use("TabsContent");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getContentProps(props.value), attrs),
        class: [
          "wui-tabs__content",
          root.variant() === "plain" && "wui-tabs__content--plain",
          props.padding === "none" && "wui-p-0",
          attrs.class,
        ],
      });
    };
  },
});
