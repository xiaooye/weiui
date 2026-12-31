// Generated from packages/core/src/blueprint/components/collapse.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 7f52cad3a25628e3
"use client";
import { semanticPart } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "../../utils/cn";

/**
 * Opens and closes a part of the page in its place, what stands below moving along. The button
 * that opens it is yours: give that `aria-expanded`, and `aria-controls` with this one's `id`.
 */
export interface CollapseProps extends Omit<ComponentPropsWithoutRef<"div">, "children" | "open"> {
  /** Whether what it holds shows. */
  open?: boolean;
  /** What it shows while it is open. */
  children?: ReactNode;
}

/**
 * Opens and closes a part of the page in its place, what stands below moving along. The button
 * that opens it is yours: give that `aria-expanded`, and `aria-controls` with this one's `id`.
 */
export const Collapse = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, CollapseProps>(function Collapse(
    { open = false, children, className, ...rest },
    ref,
  ) {
    const [localOpened, setLocalOpened] = useState(open);
    const effect0 = Boolean(open);
    const effect0Was = useRef(effect0);
    useEffect(() => {
      const was = effect0Was.current;
      effect0Was.current = effect0;
      if (!effect0 || was) return;
      setLocalOpened(true);
    }, [effect0]);
    const stateValue = open ? "open" : "closed";
    return (
      <div
        ref={ref}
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
