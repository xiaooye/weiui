// Generated from packages/core/src/blueprint/components/button.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 10e1480542dadb5f
import {
  announceOnPage,
  atSize,
  atSizes,
  type ButtonAt,
  preparePageAnnouncer,
  semanticPart,
  spinnerStrings,
} from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { ButtonGroupContext } from "../ButtonGroup/ButtonGroup";
import { asChild } from "../binding/as-child";
import { stringsOf, useConfig } from "../binding/config";
import { diagnosed } from "../binding/diagnostics";
import { addStyle, refuse } from "../binding/part-props";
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
    overlay: "wui-button--overlay",
  },
  color: {
    primary: "",
    neutral: "wui-button--neutral",
    destructive: "wui-button--destructive",
    success: "wui-button--success",
    warning: "wui-button--warning",
  },
  shape: { box: "", round: "wui-button--round" },
} as const;

export const Button = /* @__PURE__ */ defineComponent({
  name: "WuiButton",
  inheritAttrs: false,
  props: {
    /** `1`: its label stays on one line, and ends in an ellipsis where there is no room for it. */
    lines: { type: Number as PropType<1> },
    /**
     * Its size. Default: its ButtonGroup's, else `md`. `xs` is drawn 32 pixels tall and takes a
     * press over the full target.
     */
    size: { type: String as PropType<"xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "icon"> },
    /**
     * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
     * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
     * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
     * leaves unset comes from the next smaller one, then from the component's own props. It may
     * set `size`.
     */
    at: { type: Object as PropType<ButtonAt> },
    /** Out of reach: no press, and not in the tab order. */
    disabled: Boolean,
    /**
     * Not possible for now, yet pressed and focused as ever: it is drawn faintly and says
     * `aria-disabled`, and its press can tell why.
     */
    dim: Boolean,
    /**
     * Shows a spinner while an action runs: the button keeps its name and its place in the tab
     * order, takes no press, and says through the page's live region that it is loading.
     */
    loading: { type: Boolean, default: undefined },
    /** Square padding, for a button that holds only an icon (give it `aria-label`). */
    iconOnly: Boolean,
    /** Whether its icon has a dot: something is new. Say so in its `aria-label` as well. */
    dot: Boolean,
    /**
     * @remarks Visual treatment of the button: solid, outline, ghost, soft or link, or `overlay`
     * (white on a dark ground, for a button over a picture, whatever its color).
     */
    variant: {
      type: String as PropType<"solid" | "outline" | "ghost" | "soft" | "link" | "overlay">,
      default: undefined,
    },
    /**
     * @remarks Semantic color of the button, such as primary or destructive. `neutral` is the
     * text's own.
     */
    color: {
      type: String as PropType<"primary" | "neutral" | "destructive" | "success" | "warning">,
      default: undefined,
    },
    /**
     * @remarks `box` has the theme's corners. `round` is a pill, or a circle with `iconOnly`: 44,
     * 64 and 68 pixels as `lg`, `xl` and `2xl`.
     */
    shape: { type: String as PropType<"box" | "round">, default: undefined },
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
    const fallback = { variant: "solid", color: "primary", shape: "box", fullWidth: false };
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
                    h(Spinner, {
                      size: sizeUsed === "lg" || sizeUsed === "2xl" ? "md" : "sm",
                      label: "",
                    }),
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
        addStyle(
          refuse(
            {
              ...semanticPart("button", "root", {
                variant: props.variant,
                size: sizeUsed,
                disabled: props.disabled || props.loading,
              }),
              ...{ type: "button", ...attrs },
              "data-at": atSizes(props.at),
              disabled: props.disabled,
              "aria-busy": props.loading ? "true" : undefined,
              "aria-disabled": props.disabled || props.loading || props.dim ? "true" : undefined,
              "data-dim": props.dim ? "" : undefined,
              "data-loading": props.loading ? "" : undefined,
              ...diagnosed({ name: "Button", visible: "Button" }, props.asChild),
              class: [
                "wui-button",
                sizeUsed === "xs" && "wui-button--xs",
                sizeUsed === "sm" && "wui-button--sm",
                sizeUsed === "lg" && "wui-button--lg",
                sizeUsed === "xl" && "wui-button--xl",
                sizeUsed === "2xl" && "wui-button--2xl",
                sizeUsed === "icon" && "wui-button--icon",
                props.iconOnly && "wui-button--icon-only",
                props.dot && "wui-button--dotted",
                props.lines !== undefined && "wui-truncate",
                buttonVariants.variant[props.variant],
                buttonVariants.color[props.color],
                buttonVariants.shape[props.shape],
                props.fullWidth && "wui-button--full-width",
                attrs.class,
              ],
            },
            "onClick",
            () => props.loading,
          ),
          {
            "--wui-button-at-block": atSize(props.at, sizeUsed, "--wui-button-block"),
            "--wui-button-at-inline": atSize(props.at, sizeUsed, "--wui-button-inline"),
            "--wui-button-at-edge": atSize(props.at, sizeUsed, "--wui-button-edge"),
            "--wui-button-at-font": atSize(props.at, sizeUsed, "--wui-button-font"),
            "--wui-button-at-corner": atSize(props.at, sizeUsed, "--wui-button-corner"),
            "--wui-button-at-square": atSize(props.at, sizeUsed, "--wui-button-square"),
          },
        ),
      );
    };
  },
});
