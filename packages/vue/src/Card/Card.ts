// Generated from packages/core/src/blueprint/components/card.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 10cb5f88f9a0d735
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { useConfig } from "../binding/config";
import { addStyle } from "../binding/part-props";

/** The classes of Card's variants, by prop and value. */
const cardVariants = {
  variant: {
    elevated: "",
    outlined: "wui-card--outlined",
    filled: "wui-card--filled",
    flat: "wui-card--flat",
  },
} as const;

/**
 * Content that belongs together, on a surface of its own. What is given as its `picture` fills
 * it, behind all the rest: not with `asChild`.
 */
export const Card = /* @__PURE__ */ defineComponent({
  name: "WuiCard",
  inheritAttrs: false,
  props: {
    /** A color that shines over it from the corner that faces the light: a service's, a cover's. */
    tint: String,
    /** `dark`: a card that is dark on a light page as well, for what is shown by its own light. */
    scheme: { type: String as PropType<"dark"> },
    /**
     * The room between its edges and what it holds: a step of the spacing scale, or `none` for
     * content that brings its own. Unlike `flush`, it does not cut what it holds.
     */
    padding: { type: [Number, String] as PropType<"none" | 1 | 2 | 3 | 4 | 5 | 6 | 8> },
    /**
     * What it holds reaches its edges and is cut by its corners, such as a map or a frame. The
     * card has no padding then.
     */
    flush: Boolean,
    /**
     * @remarks Surface treatment of the card: elevated, outlined, filled, or `flat` (the raised
     * surface with no line and no shadow, padded itself: its parts add none).
     */
    variant: {
      type: String as PropType<"elevated" | "outlined" | "filled" | "flat">,
      default: undefined,
    },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ picture?: () => VNode[]; default?: () => VNode[] }>,
  setup(supplied, { attrs, slots }) {
    const env = useConfig();
    const fallback = { variant: "elevated" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.Card?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    return () => {
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, [
              slots.picture !== undefined
                ? h("div", { class: "wui-card__picture" }, slots.picture?.())
                : null,
              slots.default?.(),
            ]))(
        addStyle(
          {
            ...semanticPart("card", "root", { variant: props.variant }),
            ...attrs,
            class: [
              "wui-card",
              props.tint !== undefined && "wui-card--tinted",
              props.scheme === "dark" && "wui-card--dark",
              props.scheme === "dark" && "dark",
              slots.picture !== undefined && "wui-card--pictured",
              props.flush && "wui-card--flush",
              props.padding !== undefined && `wui-p-${props.padding}`,
              cardVariants.variant[props.variant],
              attrs.class,
            ],
          },
          { "--wui-card-tint": props.tint },
        ),
      );
    };
  },
});

export const CardHeader = /* @__PURE__ */ defineComponent({
  name: "WuiCardHeader",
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
        class: ["wui-card__header", attrs.class],
      });
    };
  },
});

export const CardContent = /* @__PURE__ */ defineComponent({
  name: "WuiCardContent",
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
        class: ["wui-card__content", attrs.class],
      });
    };
  },
});

export const CardFooter = /* @__PURE__ */ defineComponent({
  name: "WuiCardFooter",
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
        class: ["wui-card__footer", attrs.class],
      });
    };
  },
});
