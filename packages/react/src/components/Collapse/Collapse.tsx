// Generated from packages/core/src/blueprint/components/collapse.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 93c4dc877e5b4c9c
"use client";
import { semanticPart, settleCollapse } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFollowingBeforePaint } from "../../headless/hooks/use-page";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { cn } from "../../utils/cn";

/**
 * Opens and closes a part of the page in its place, what stands below moving along. The button
 * that opens it is yours: give that `aria-expanded`, and `aria-controls` with this one's `id`.
 */
export interface CollapseProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "maxAnimated" | "open"> {
  /** Whether what it holds shows. */
  open?: boolean;
  /**
   * The tallest content it moves for, in pixels: taller, it opens and closes at once, since more of
   * the page would move than an eye can follow.
   */
  maxAnimated?: number;
  /** What it shows while it is open. */
  children?: ReactNode;
}

/**
 * Opens and closes a part of the page in its place, what stands below moving along. The button
 * that opens it is yours: give that `aria-expanded`, and `aria-controls` with this one's `id`.
 */
export const Collapse = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, CollapseProps>(function Collapse(
    { open = false, maxAnimated = 240, children, className, ...rest },
    ref,
  ) {
    const [localOpened, setLocalOpened] = useState(open);
    const elementRef = useRef<HTMLDivElement>(null);
    const effect0 = open;
    const effect0Arg0 = maxAnimated;
    useFollowingBeforePaint(effect0, () => settleCollapse(elementRef.current, effect0Arg0));
    const effect1 = Boolean(open);
    const effect1Was = useRef(effect1);
    useEffect(() => {
      const was = effect1Was.current;
      effect1Was.current = effect1;
      if (!effect1 || was) return;
      setLocalOpened(true);
    }, [effect1]);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const stateValue = open ? "open" : "closed";
    return (
      <div
        ref={setRef}
        {...semanticPart("collapse", "root", { state: stateValue })}
        {...rest}
        inert={!open}
        className={cn("wui-collapse", className)}
      >
        <div className="wui-collapse__content">{open || localOpened ? children : null}</div>
      </div>
    );
  }),
  { displayName: "Collapse" },
);
