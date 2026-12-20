// Generated from packages/core/src/blueprint/components/kbd.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 0353cedb36fce267
"use client";
import { formatShortcut, kbdStrings as kbdDefaults, semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { useEnvironment } from "../../headless/hooks/use-environment";
import { useFormat, useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** A key, or a shortcut, as the keyboard shows it. */
export interface KbdProps extends Omit<ComponentPropsWithoutRef<"kbd">, "children" | "shortcut"> {
  /**
   * A shortcut to show, as `"mod+k"` or `"shift+?"`: `mod` is ⌘ on Apple platforms and Ctrl
   * elsewhere, decided on the client once hydrated. A reader hears every key by name. Without it,
   * the content is shown as it is.
   */
  shortcut?: string;
  /** Custom keycap content, used in place of the shortcut representation. */
  children?: ReactNode;
}

/** A key, or a shortcut, as the keyboard shows it. */
export const Kbd = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, KbdProps>(function Kbd(
    { shortcut, children, className, ...rest },
    ref,
  ) {
    const platform = useEnvironment("platform");
    const kbdStrings = useGroupStrings("kbd", kbdDefaults);
    const format = useFormat();
    return (
      <kbd
        ref={ref}
        {...semanticPart("kbd", "root")}
        {...rest}
        className={cn("wui-kbd", className)}
      >
        {shortcut != null ? (
          <>
            <span aria-hidden="true">
              {formatShortcut(shortcut, platform, kbdStrings, format)?.text}
            </span>
            <span className="wui-sr-only">
              {formatShortcut(shortcut, platform, kbdStrings, format)?.label}
            </span>
          </>
        ) : (
          children
        )}
      </kbd>
    );
  }),
  { displayName: "Kbd" },
);
