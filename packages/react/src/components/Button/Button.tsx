// Generated from packages/core/src/blueprint/components/button.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 311abd1a8ba8618f
"use client";
import {
  announceOnPage,
  atSize,
  atSizes,
  type ButtonAt,
  preparePageAnnouncer,
  semanticPart,
  spinnerStrings as spinnerDefaults,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
} from "react";
import { useAccessibleNameRef } from "../../headless/hooks/use-diagnostics";
import { Slot } from "../../headless/utils/slot";
import { useGroupStrings, useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";
import { ButtonGroupContext } from "../ButtonGroup/ButtonGroup";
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

export interface ButtonProps
  extends Omit<
    ComponentPropsWithoutRef<"button">,
    | "asChild"
    | "at"
    | "children"
    | "color"
    | "dim"
    | "disabled"
    | "dot"
    | "endIcon"
    | "fullWidth"
    | "iconOnly"
    | "lines"
    | "loading"
    | "shape"
    | "size"
    | "startIcon"
    | "variant"
  > {
  /** `1`: its label stays on one line, and ends in an ellipsis where there is no room for it. */
  lines?: 1;
  /**
   * Its size. Default: its ButtonGroup's, else `md`. `xs` is drawn 32 pixels tall and takes a press
   * over the full target.
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "icon";
  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768, `lg`
   * 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it leaves unset
   * comes from the next smaller one, then from the component's own props. It may set `size`.
   */
  at?: ButtonAt;
  /** Out of reach: no press, and not in the tab order. */
  disabled?: boolean;
  /**
   * Not possible for now, yet pressed and focused as ever: it is drawn faintly and says
   * `aria-disabled`, and its press can tell why.
   */
  dim?: boolean;
  /**
   * Shows a spinner while an action runs: the button keeps its name and its place in the tab order,
   * takes no press, and says through the page's live region that it is loading.
   */
  loading?: boolean;
  /** Square padding, for a button that holds only an icon (give it `aria-label`). */
  iconOnly?: boolean;
  /** Whether its icon has a dot: something is new. Say so in its `aria-label` as well. */
  dot?: boolean;
  /**
   * @remarks Visual treatment of the button: solid, outline, ghost, soft or link, or `overlay`
   * (white on a dark ground, for a button over a picture, whatever its color).
   */
  variant?: "solid" | "outline" | "ghost" | "soft" | "link" | "overlay";
  /**
   * @remarks Semantic color of the button, such as primary or destructive. `neutral` is the text's
   * own.
   */
  color?: "primary" | "neutral" | "destructive" | "success" | "warning";
  /**
   * @remarks `box` has the theme's corners. `round` is a pill, or a circle with `iconOnly`: 44, 64
   * and 68 pixels as `lg`, `xl` and `2xl`.
   */
  shape?: "box" | "round";
  /** @remarks Expands the button to the width of its container. */
  fullWidth?: boolean;
  /** The content of its `startIcon` slot. */
  startIcon?: ReactNode;
  /** The content of its `endIcon` slot. */
  endIcon?: ReactNode;
  /** Visible button label, icon or both. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const Button = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    {
      lines,
      size,
      at,
      disabled = false,
      dim = false,
      loading,
      iconOnly = false,
      dot = false,
      variant: suppliedVariant,
      color: suppliedColor,
      shape: suppliedShape,
      fullWidth: suppliedFullWidth,
      startIcon,
      endIcon,
      asChild = false,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.Button;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "solid") : suppliedVariant;
    const color = suppliedColor === undefined ? (configured?.color ?? "primary") : suppliedColor;
    const shape = suppliedShape === undefined ? (configured?.shape ?? "box") : suppliedShape;
    const fullWidth =
      suppliedFullWidth === undefined ? (configured?.fullWidth ?? false) : suppliedFullWidth;
    const spinnerStrings = useGroupStrings("spinner", spinnerDefaults);
    const buttonGroup = useContext(ButtonGroupContext);
    const effect0 = loading != null;
    useEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = preparePageAnnouncer(document);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect0]);
    const effect1 = Boolean(loading);
    const effect1Was = useRef(effect1);
    const effect1Arg0 = spinnerStrings?.label;
    useEffect(() => {
      const was = effect1Was.current;
      effect1Was.current = effect1;
      if (!effect1 || was) return;
      announceOnPage(document, effect1Arg0);
    }, [effect1, effect1Arg0]);
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("Button", asChild, ref);
    const wuiButtonAtBlockStyle = atSize(
      at,
      size ?? buttonGroup?.size ?? "md",
      "--wui-button-block",
    );
    const wuiButtonAtInlineStyle = atSize(
      at,
      size ?? buttonGroup?.size ?? "md",
      "--wui-button-inline",
    );
    const wuiButtonAtEdgeStyle = atSize(at, size ?? buttonGroup?.size ?? "md", "--wui-button-edge");
    const wuiButtonAtFontStyle = atSize(at, size ?? buttonGroup?.size ?? "md", "--wui-button-font");
    const wuiButtonAtCornerStyle = atSize(
      at,
      size ?? buttonGroup?.size ?? "md",
      "--wui-button-corner",
    );
    const wuiButtonAtSquareStyle = atSize(
      at,
      size ?? buttonGroup?.size ?? "md",
      "--wui-button-square",
    );
    const sizeValue = size ?? buttonGroup?.size ?? "md";
    const disabledValue = disabled || loading;
    const elementProps = {
      ...semanticPart("button", "root", { variant, size: sizeValue, disabled: disabledValue }),
      type: asChild ? undefined : "button",
      ...rest,
      "data-at": atSizes(at),
      disabled,
      "aria-busy": loading ? "true" : undefined,
      "aria-disabled": disabled || loading || dim ? "true" : undefined,
      "data-dim": dim ? "" : undefined,
      "data-loading": loading ? "" : undefined,
      onClick: (event: ReactMouseEvent<HTMLButtonElement>) => {
        if (loading) {
          event.preventDefault();
          return;
        }
        rest.onClick?.(event);
      },
      style: {
        ...style,
        ...(wuiButtonAtBlockStyle === undefined
          ? {}
          : { "--wui-button-at-block": wuiButtonAtBlockStyle }),
        ...(wuiButtonAtInlineStyle === undefined
          ? {}
          : { "--wui-button-at-inline": wuiButtonAtInlineStyle }),
        ...(wuiButtonAtEdgeStyle === undefined
          ? {}
          : { "--wui-button-at-edge": wuiButtonAtEdgeStyle }),
        ...(wuiButtonAtFontStyle === undefined
          ? {}
          : { "--wui-button-at-font": wuiButtonAtFontStyle }),
        ...(wuiButtonAtCornerStyle === undefined
          ? {}
          : { "--wui-button-at-corner": wuiButtonAtCornerStyle }),
        ...(wuiButtonAtSquareStyle === undefined
          ? {}
          : { "--wui-button-at-square": wuiButtonAtSquareStyle }),
      },
      className: cn(
        "wui-button",
        sizeValue === "xs" && "wui-button--xs",
        sizeValue === "sm" && "wui-button--sm",
        sizeValue === "lg" && "wui-button--lg",
        sizeValue === "xl" && "wui-button--xl",
        sizeValue === "2xl" && "wui-button--2xl",
        sizeValue === "icon" && "wui-button--icon",
        iconOnly && "wui-button--icon-only",
        dot && "wui-button--dotted",
        lines != null && "wui-truncate",
        buttonVariants.variant[variant],
        buttonVariants.color[color],
        buttonVariants.shape[shape],
        fullWidth && "wui-button--full-width",
        className,
      ),
    } as const;
    return asChild ? (
      <Slot ref={nameRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <button ref={nameRef} {...elementProps}>
        {loading ? (
          <span aria-hidden="true" className="wui-button-icon">
            <Spinner size={sizeValue === "lg" || sizeValue === "2xl" ? "md" : "sm"} label="" />
          </span>
        ) : null}
        {!loading && startIcon != null ? (
          <span aria-hidden="true" className="wui-button-icon">
            {startIcon}
          </span>
        ) : null}
        <span className="wui-button-label">{children}</span>
        {endIcon != null ? (
          <span aria-hidden="true" className="wui-button-icon">
            {endIcon}
          </span>
        ) : null}
      </button>
    );
  }),
  { displayName: "Button" },
);
