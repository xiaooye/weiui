// Generated from packages/core/src/blueprint/components/avatar.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated d07b5805d60f5714
"use client";
import { initialsOf, nameColorOf, semanticPart } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePartChecksRef } from "../../headless/hooks/use-diagnostics";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useRegistration } from "../../headless/utils/registry";
import { Slot } from "../../headless/utils/slot";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";
import { AvatarGroupContext, AvatarGroupRegistry } from "../AvatarGroup/AvatarGroup";

/** The classes of Avatar's variants, by prop and value. */
const avatarVariants = {
  size: { sm: "wui-avatar--sm", md: "", lg: "wui-avatar--lg", xl: "wui-avatar--xl" },
} as const;

export interface AvatarProps
  extends Omit<
    ComponentPropsWithoutRef<"span">,
    "alt" | "children" | "colorFromName" | "name" | "size" | "src"
  > {
  /** Whose it is: their initials stand in for a picture. */
  name?: string;
  /** Whether its background is the color of its name. Default: when it has a name. */
  colorFromName?: boolean;
  /** The picture. */
  src?: string;
  /** What the picture shows. Default: the name. */
  alt?: string;
  /** @remarks Diameter of the avatar. */
  size?: "sm" | "md" | "lg" | "xl";
  /** Custom image or fallback parts replacing the automatically generated avatar content. */
  children?: ReactNode;
}

export const Avatar = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
    { name, colorFromName, src, alt, size: suppliedSize, children, className, ...rest },
    ref,
  ) {
    const configured = useProvided().defaults?.Avatar;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
    const avatarGroup = useContext(AvatarGroupContext);
    const [localFailed, setLocalFailed] = useState(false);
    const avatarRef = useRef<HTMLSpanElement>(null);
    const registration = useRegistration(useContext(AvatarGroupRegistry), "item", avatarRef);
    const setRef = useMemo(() => mergeRefs<HTMLSpanElement>(ref, avatarRef), [ref]);
    const partRef = usePartChecksRef<HTMLSpanElement>({ image: "Avatar" }, setRef);
    if (!(!(avatarGroup != null) || registration.index < (avatarGroup?.max ?? 0))) return null;
    return (
      <span
        ref={partRef}
        {...semanticPart("avatar", "root")}
        {...rest}
        className={cn(
          "wui-avatar",
          name != null &&
            (colorFromName ?? true) &&
            nameColorOf(name ?? "") === "primary" &&
            "wui-avatar--primary",
          name != null &&
            (colorFromName ?? true) &&
            nameColorOf(name ?? "") === "success" &&
            "wui-avatar--success",
          name != null &&
            (colorFromName ?? true) &&
            nameColorOf(name ?? "") === "warning" &&
            "wui-avatar--warning",
          name != null &&
            (colorFromName ?? true) &&
            nameColorOf(name ?? "") === "destructive" &&
            "wui-avatar--destructive",
          avatarVariants.size[size],
          className,
        )}
      >
        {src != null && !localFailed ? (
          <img
            src={src}
            alt={alt ?? name ?? ""}
            data-alt-missing={alt != null || name ? undefined : ""}
            onError={() => {
              setLocalFailed(true);
            }}
            className="wui-avatar__image"
          />
        ) : (
          (children ??
          (name != null ? <span className="wui-avatar__fallback">{initialsOf(name)}</span> : null))
        )}
      </span>
    );
  }),
  { displayName: "Avatar" },
);

/** Its picture, written out. */
export interface AvatarImageProps
  extends Omit<ComponentPropsWithoutRef<"img">, "alt" | "children"> {
  /** Describe the image, or pass an empty string for a decorative picture. */
  alt?: string;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** Its picture, written out. */
export const AvatarImage = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLImageElement, AvatarImageProps>(function AvatarImage(
    { alt, children, className, ...rest },
    ref,
  ) {
    const partRef = usePartChecksRef<HTMLImageElement>({ image: "AvatarImage" }, ref);
    return (
      <img
        ref={partRef}
        {...rest}
        alt={alt ?? ""}
        data-alt-missing={alt != null ? undefined : ""}
        className={cn("wui-avatar__image", className)}
      />
    );
  }),
  { displayName: "AvatarImage" },
);

/** What stands in for its picture, written out. */
export interface AvatarFallbackProps
  extends Omit<ComponentPropsWithoutRef<"span">, "asChild" | "children"> {
  /** Content displayed while the avatar image is unavailable. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** What stands in for its picture, written out. */
export const AvatarFallback = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, AvatarFallbackProps>(function AvatarFallback(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = { ...rest, className: cn("wui-avatar__fallback", className) } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <span ref={ref} {...elementProps}>
        {children}
      </span>
    );
  }),
  { displayName: "AvatarFallback" },
);
