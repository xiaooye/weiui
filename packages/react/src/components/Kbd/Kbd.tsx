// Generated from packages/core/src/blueprint/components/kbd.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 3fc058c83eaa8361
"use client";
import { formatShortcut, semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { useEnvironment } from "../../headless/hooks/use-environment";
import { useStrings, useWeiUI } from "../../provider/WeiUIProvider";
import { cn } from "../../utils/cn";

/** A key, or a shortcut, as the keyboard shows it. */
export interface KbdProps extends Omit<ComponentPropsWithoutRef<"kbd">, "children" | "shortcut"> {
  /**
   * A shortcut to show, as `"mod+k"` or `"shift+?"`: `mod` is ⌘ on Apple platforms and Ctrl
   * elsewhere, decided on the client once hydrated. A reader hears every key by name. Without it,
   * the content is shown as it is.
   */
  shortcut?: string;
  children?: ReactNode;
}

/** A key, or a shortcut, as the keyboard shows it. */
export const Kbd = /* @__PURE__ */ Object.assign(
  forwardRef<HTMLElement, KbdProps>(function Kbd({ shortcut, children, className, ...rest }, ref) {
    const platform = useEnvironment("platform");
    const { strings: kbdStrings } = useStrings("kbd");
    const weiui = useWeiUI();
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
              {formatShortcut(shortcut, platform, kbdStrings, weiui.format)?.text}
            </span>
            <span className="wui-sr-only">
              {formatShortcut(shortcut, platform, kbdStrings, weiui.format)?.label}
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
