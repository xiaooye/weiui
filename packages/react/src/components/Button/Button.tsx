// Generated from packages/core/src/blueprint/components/button.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated b10f00f0d8e1c5e4
"use client";
import {
  announceOnPage,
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
  },
  color: {
    primary: "",
    destructive: "wui-button--destructive",
    success: "wui-button--success",
    warning: "wui-button--warning",
  },
} as const;

export interface ButtonProps
  extends Omit<
    ComponentPropsWithoutRef<"button">,
    | "asChild"
    | "children"
    | "color"
    | "disabled"
    | "endIcon"
    | "fullWidth"
    | "iconOnly"
    | "loading"
    | "size"
    | "startIcon"
    | "variant"
  > {
  /** Its size. Default: its ButtonGroup's, else `md`. */
  size?: "sm" | "md" | "lg" | "xl" | "icon";
  /** Out of reach: no press, and not in the tab order. */
  disabled?: boolean;
  /**
   * Shows a spinner while an action runs: the button keeps its name and its place in the tab order,
   * takes no press, and says through the page's live region that it is loading.
   */
  loading?: boolean;
  /** Square padding, for a button that holds only an icon (give it `aria-label`). */
  iconOnly?: boolean;
  /** @remarks Visual treatment of the button: solid, outline, ghost, soft or link. */
  variant?: "solid" | "outline" | "ghost" | "soft" | "link";
  /** @remarks Semantic color of the button, such as primary or destructive. */
  color?: "primary" | "destructive" | "success" | "warning";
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
      size,
      disabled = false,
      loading,
      iconOnly = false,
      variant: suppliedVariant,
      color: suppliedColor,
      fullWidth: suppliedFullWidth,
      startIcon,
      endIcon,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.Button;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "solid") : suppliedVariant;
    const color = suppliedColor === undefined ? (configured?.color ?? "primary") : suppliedColor;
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
    const sizeValue = size ?? buttonGroup?.size ?? "md";
    const disabledValue = disabled || loading;
    const elementProps = {
      ...semanticPart("button", "root", { variant, size: sizeValue, disabled: disabledValue }),
      type: asChild ? undefined : "button",
      ...rest,
      disabled,
      "aria-busy": loading ? "true" : undefined,
      "aria-disabled": disabledValue ? "true" : undefined,
      "data-loading": loading ? "" : undefined,
      onClick: (event: ReactMouseEvent<HTMLButtonElement>) => {
        if (loading) {
          event.preventDefault();
          return;
        }
        rest.onClick?.(event);
      },
      className: cn(
        "wui-button",
        sizeValue === "sm" && "wui-button--sm",
        sizeValue === "lg" && "wui-button--lg",
        sizeValue === "xl" && "wui-button--xl",
        sizeValue === "icon" && "wui-button--icon",
        iconOnly && "wui-button--icon-only",
        buttonVariants.variant[variant],
        buttonVariants.color[color],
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
            <Spinner size={sizeValue === "lg" ? "md" : "sm"} label="" />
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
