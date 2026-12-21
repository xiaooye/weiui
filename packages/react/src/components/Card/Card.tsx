// Generated from packages/core/src/blueprint/components/card.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated fe50b1f33e4e247f
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** The classes of Card's variants, by prop and value. */
const cardVariants = {
  variant: { elevated: "", outlined: "wui-card--outlined", filled: "wui-card--filled" },
} as const;

export interface CardProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children" | "variant"> {
  /** @remarks Surface treatment of the card: elevated, outlined or filled. */
  variant?: "elevated" | "outlined" | "filled";
  /** CardHeader, CardContent, CardFooter or other content of the card. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const Card = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, CardProps>(function Card(
    { variant: suppliedVariant, asChild = false, children, className, ...rest },
    ref,
  ) {
    const configured = useProvided().defaults?.Card;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "elevated") : suppliedVariant;
    const elementProps = {
      ...semanticPart("card", "root", { variant }),
      ...rest,
      className: cn("wui-card", cardVariants.variant[variant], className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "Card" },
);

export interface CardHeaderProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Heading and supporting controls in the card header. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const CardHeader = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, CardHeaderProps>(function CardHeader(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = { ...rest, className: cn("wui-card__header", className) } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "CardHeader" },
);

export interface CardContentProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Main content of the card. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const CardContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, CardContentProps>(function CardContent(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = { ...rest, className: cn("wui-card__content", className) } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "CardContent" },
);

export interface CardFooterProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** Actions or supporting content at the bottom of the card. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const CardFooter = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, CardFooterProps>(function CardFooter(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = { ...rest, className: cn("wui-card__footer", className) } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "CardFooter" },
);
