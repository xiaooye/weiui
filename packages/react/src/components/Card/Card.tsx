// Generated from packages/core/src/blueprint/components/card.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated f3e0aca2b739cd1d
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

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
export interface CardProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "asChild" | "children" | "flush" | "padding" | "picture" | "scheme" | "tint" | "variant"
  > {
  /** A color that shines over it from the corner that faces the light: a service's, a cover's. */
  tint?: string;
  /** `dark`: a card that is dark on a light page as well, for what is shown by its own light. */
  scheme?: "dark";
  /**
   * The room between its edges and what it holds: a step of the spacing scale, or `none` for
   * content that brings its own. Unlike `flush`, it does not cut what it holds.
   */
  padding?: "none" | 1 | 2 | 3 | 4 | 5 | 6 | 8;
  /**
   * What it holds reaches its edges and is cut by its corners, such as a map or a frame. The card
   * has no padding then.
   */
  flush?: boolean;
  /**
   * @remarks Surface treatment of the card: elevated, outlined, filled, or `flat` (the raised
   * surface with no line and no shadow, padded itself: its parts add none).
   */
  variant?: "elevated" | "outlined" | "filled" | "flat";
  /** The content of its `picture` slot. */
  picture?: ReactNode;
  /**
   * CardHeader, CardContent, CardFooter or other content of the card. A picture at its top or its
   * end reaches its edges and has its corners.
   */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * Content that belongs together, on a surface of its own. What is given as its `picture` fills
 * it, behind all the rest: not with `asChild`.
 */
export const Card = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, CardProps>(function Card(
    {
      tint,
      scheme,
      padding,
      flush = false,
      variant: suppliedVariant,
      picture,
      asChild = false,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.Card;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "elevated") : suppliedVariant;
    const elementProps = {
      ...semanticPart("card", "root", { variant }),
      ...rest,
      style: { ...style, ...(tint === undefined ? {} : { "--wui-card-tint": tint }) },
      className: cn(
        "wui-card",
        tint != null && "wui-card--tinted",
        scheme === "dark" && "wui-card--dark",
        scheme === "dark" && "dark",
        picture != null && "wui-card--pictured",
        flush && "wui-card--flush",
        padding !== undefined && `wui-p-${padding}`,
        cardVariants.variant[variant],
        className,
      ),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {picture != null ? <div className="wui-card__picture">{picture}</div> : null}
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
