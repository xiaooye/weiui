// Generated from packages/core/src/blueprint/components/button.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated aeed1011d820b9db
import { announceOnPage, preparePageAnnouncer, semanticPart, spinnerStrings } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { ButtonGroupContext } from "../ButtonGroup/ButtonGroup";
import { asChild } from "../binding/as-child";
import { stringsOf, useConfig } from "../binding/config";
import { diagnosed } from "../binding/diagnostics";
import { refuse } from "../binding/part-props";
import { onRise, whileOn } from "../binding/when";
import { Spinner } from "../Spinner/Spinner";

/** The classes of Button's variants, by prop and value. */
const buttonVariants = {
  variant: {
    solid: "wui-button--solid",
    outline: "wui-button--outline",
    ghost: "wui-button--ghost",
    soft: "wui-button--soft",
    link: "wui-button--link",
  },
  color: {
    primary: "",
    destructive: "wui-button--destructive",
    success: "wui-button--success",
    warning: "wui-button--warning",
  },
} as const;

export const Button = /* @__PURE__ */ defineComponent({
  name: "WuiButton",
  inheritAttrs: false,
  props: {
    /** Its size. Default: its ButtonGroup's, else `md`. */
    size: { type: String as PropType<"sm" | "md" | "lg" | "xl" | "icon"> },
    /** Out of reach: no press, and not in the tab order. */
    disabled: Boolean,
    /**
     * Shows a spinner while an action runs: the button keeps its name and its place in the tab
     * order, takes no press, and says through the page's live region that it is loading.
     */
    loading: { type: Boolean, default: undefined },
    /** Square padding, for a button that holds only an icon (give it `aria-label`). */
    iconOnly: Boolean,
    /** @remarks Visual treatment of the button: solid, outline, ghost, soft or link. */
    variant: {
      type: String as PropType<"solid" | "outline" | "ghost" | "soft" | "link">,
      default: undefined,
    },
    /** @remarks Semantic color of the button, such as primary or destructive. */
    color: {
      type: String as PropType<"primary" | "destructive" | "success" | "warning">,
      default: undefined,
    },
    /** @remarks Expands the button to the width of its container. */
    fullWidth: { type: Boolean, default: undefined },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{
    startIcon?: () => VNode[];
    default?: () => VNode[];
    endIcon?: () => VNode[];
  }>,
  setup(supplied, { attrs, slots }) {
    const env = useConfig();
    const fallback = { variant: "solid", color: "primary", fullWidth: false };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.Button?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const buttonGroup = ButtonGroupContext.optional();
    whileOn(
      () => props.loading !== undefined,
      () => preparePageAnnouncer(document),
    );
    onRise(
      () => props.loading,
      () => {
        announceOnPage(document, stringsOf(env, "spinner", spinnerStrings)?.label);
      },
    );
    return () => {
      const sizeUsed = props.size ?? buttonGroup?.size ?? "md";
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("button", ownProps, [
              props.loading
                ? h(
                    "span",
                    { "aria-hidden": "true", class: "wui-button-icon" },
                    h(Spinner, { size: sizeUsed === "lg" ? "md" : "sm", label: "" }),
                  )
                : null,
              !props.loading && slots.startIcon !== undefined
                ? h(
                    "span",
                    { "aria-hidden": "true", class: "wui-button-icon" },
                    slots.startIcon?.(),
                  )
                : null,
              h("span", { class: "wui-button-label" }, slots.default?.()),
              slots.endIcon !== undefined
                ? h("span", { "aria-hidden": "true", class: "wui-button-icon" }, slots.endIcon?.())
                : null,
            ]))(
        refuse(
          {
            ...semanticPart("button", "root", {
              variant: props.variant,
              size: sizeUsed,
              disabled: props.disabled || props.loading,
            }),
            ...{ type: "button", ...attrs },
            disabled: props.disabled,
            "aria-busy": props.loading ? "true" : undefined,
            "aria-disabled": props.disabled || props.loading ? "true" : undefined,
            "data-loading": props.loading ? "" : undefined,
            ...diagnosed({ name: "Button", visible: "Button" }, props.asChild),
            class: [
              "wui-button",
              sizeUsed === "sm" && "wui-button--sm",
              sizeUsed === "lg" && "wui-button--lg",
              sizeUsed === "xl" && "wui-button--xl",
              sizeUsed === "icon" && "wui-button--icon",
              props.iconOnly && "wui-button--icon-only",
              buttonVariants.variant[props.variant],
              buttonVariants.color[props.color],
              props.fullWidth && "wui-button--full-width",
              attrs.class,
            ],
          },
          "onClick",
          () => props.loading,
        ),
      );
    };
  },
});
