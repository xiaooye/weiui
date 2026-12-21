// Generated from packages/core/src/blueprint/components/link.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 724647767255e127
"use client";
import { isExternalHref, semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

export interface LinkProps
  extends Omit<
    ComponentPropsWithoutRef<"a">,
    "asChild" | "children" | "external" | "href" | "showExternalIcon" | "underline"
  > {
  /** Where it leads. */
  href?: string;
  /** Whether it leads off the site. Default: told from `href`. */
  external?: boolean;
  /** When its text is underlined. */
  underline?: "always" | "hover" | "none";
  /** Whether an external link draws its icon. */
  showExternalIcon?: boolean;
  /** Visible text, icon or other content of the link. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const Link = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLAnchorElement, LinkProps>(function Link(
    {
      href,
      external,
      underline = "always",
      showExternalIcon = true,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const elementProps = {
      ...semanticPart("link", "root"),
      ...rest,
      href,
      "data-external": (external ?? isExternalHref(href)) ? "" : undefined,
      "data-underline": underline,
      target: (external ?? isExternalHref(href)) ? "_blank" : undefined,
      rel: (external ?? isExternalHref(href)) ? "noopener noreferrer" : undefined,
      className: cn("wui-link", className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <a ref={ref} {...elementProps}>
        {children}
        {(external ?? isExternalHref(href)) && showExternalIcon ? (
          <span aria-hidden="true" className="wui-link__external-icon">
            {"↗"}
          </span>
        ) : null}
      </a>
    );
  }),
  { displayName: "Link" },
);
