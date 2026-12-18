// Generated from packages/core/src/blueprint/components/button.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 5b6429de3cf5927a
import { announceOnPage, preparePageAnnouncer, semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { ButtonGroupContext } from "../ButtonGroup/ButtonGroup";
import { onRise, whileOn } from "../binding/page";
import { refuse } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";
import { asChild } from "../binding/slots";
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
  color: { primary: "", destructive: "wui-button--destructive", success: "", warning: "" },
} as const;

export const Button = defineComponent({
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
    variant: {
      type: String as PropType<"solid" | "outline" | "ghost" | "soft" | "link">,
      default: "solid",
    },
    color: {
      type: String as PropType<"primary" | "destructive" | "success" | "warning">,
      default: "primary",
    },
    fullWidth: { type: Boolean, default: false },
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
  setup(props, { attrs, slots }) {
    const env = useWeiUI();
    const buttonGroup = ButtonGroupContext.optional();
    whileOn(
      () => props.loading !== undefined,
      () => preparePageAnnouncer(document),
    );
    onRise(
      () => props.loading,
      () => {
        announceOnPage(document, env.strings("spinner")?.label);
      },
    );
    return () => {
      return props.asChild
        ? asChild(
            slots.default?.(),
            refuse(
              {
                ...semanticPart("button", "root", {
                  variant: props.variant,
                  size: props.size ?? buttonGroup?.size ?? "md",
                  disabled: props.disabled || props.loading,
                }),
                ...{ type: "button", ...attrs },
                disabled: props.disabled,
                "aria-busy": props.loading ? "true" : undefined,
                "aria-disabled": props.disabled || props.loading ? "true" : undefined,
                "data-loading": props.loading ? "" : undefined,
                class: [
                  "wui-button",
                  (props.size ?? buttonGroup?.size ?? "md") === "sm" && "wui-button--sm",
                  (props.size ?? buttonGroup?.size ?? "md") === "lg" && "wui-button--lg",
                  (props.size ?? buttonGroup?.size ?? "md") === "xl" && "wui-button--xl",
                  (props.size ?? buttonGroup?.size ?? "md") === "icon" && "wui-button--icon",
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
          )
        : h(
            "button",
            refuse(
              {
                ...semanticPart("button", "root", {
                  variant: props.variant,
                  size: props.size ?? buttonGroup?.size ?? "md",
                  disabled: props.disabled || props.loading,
                }),
                ...{ type: "button", ...attrs },
                disabled: props.disabled,
                "aria-busy": props.loading ? "true" : undefined,
                "aria-disabled": props.disabled || props.loading ? "true" : undefined,
                "data-loading": props.loading ? "" : undefined,
                class: [
                  "wui-button",
                  (props.size ?? buttonGroup?.size ?? "md") === "sm" && "wui-button--sm",
                  (props.size ?? buttonGroup?.size ?? "md") === "lg" && "wui-button--lg",
                  (props.size ?? buttonGroup?.size ?? "md") === "xl" && "wui-button--xl",
                  (props.size ?? buttonGroup?.size ?? "md") === "icon" && "wui-button--icon",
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
            [
              props.loading
                ? h(
                    "span",
                    { "aria-hidden": "true", class: "wui-button-icon" },
                    h(Spinner, {
                      size: (props.size ?? buttonGroup?.size ?? "md") === "lg" ? "md" : "sm",
                      label: "",
                    }),
                  )
                : null,
              !props.loading && slots.startIcon !== undefined
                ? h("span", { class: "wui-button-icon" }, slots.startIcon?.())
                : null,
              h("span", { class: "wui-button-label" }, slots.default?.()),
              slots.endIcon !== undefined
                ? h("span", { class: "wui-button-icon" }, slots.endIcon?.())
                : null,
            ],
          );
    };
  },
});
