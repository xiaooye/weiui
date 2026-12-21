// Generated from packages/core/src/blueprint/components/code.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 467fde223f445b9b
"use client";
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode, useMemo, useRef } from "react";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { cn } from "../../utils/cn";

/** Code: inline, or as a block of its own. */
export interface CodeProps extends Omit<ComponentPropsWithoutRef<"code">, "children" | "inline"> {
  /** Inline in the text; off, a block (`pre`) of its own. */
  inline?: boolean;
  /** The code fragment displayed with code typography. */
  children?: ReactNode;
}

/** Code: inline, or as a block of its own. */
export const Code = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, CodeProps>(function Code(
    { inline = true, children, className, ...rest },
    ref,
  ) {
    const codeRef = useRef<HTMLElement>(null);
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, codeRef), [ref]);
    return inline ? (
      <code
        ref={setRef}
        {...semanticPart("code", "root")}
        {...rest}
        className={cn("wui-code", className)}
      >
        {children}
      </code>
    ) : (
      <pre {...semanticPart("code", "root")} className={cn("wui-code-block", className)}>
        <code ref={setRef} {...rest}>
          {children}
        </code>
      </pre>
    );
  }),
  { displayName: "Code" },
);
