"use client";
import { createTooltipGroup, type TooltipController, type TooltipGroup } from "@weiui/core";
import {
  type CSSProperties,
  createContext,
  type HTMLAttributes,
  type MutableRefObject,
  type ReactNode,
  useContext,
  useRef,
  useState,
} from "react";
import { useFloatingMenu } from "../../headless";
import { TooltipTriggerElement } from "../../headless/components/Tooltip/TooltipTriggerElement";
import { useTooltip } from "../../headless/components/Tooltip/use-tooltip";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { Portal } from "../Portal";

type TooltipSide = "top" | "right" | "bottom" | "left";
type TooltipAlign = "start" | "center" | "end";

type FloatingPlacement =
  | "top"
  | "right"
  | "bottom"
  | "left"
  | "top-start"
  | "top-end"
  | "right-start"
  | "right-end"
  | "bottom-start"
  | "bottom-end"
  | "left-start"
  | "left-end";

function toPlacement(side: TooltipSide, align: TooltipAlign): FloatingPlacement {
  if (align === "center") return side;
  return `${side}-${align}` as FloatingPlacement;
}

interface TooltipProviderValue {
  delayDuration: number;
  skipDelayDuration: number;
  /** What the tooltips under the provider know of one another; none without a provider. */
  group?: TooltipGroup;
}

// Default `delayDuration: 0` when no provider is used keeps backward
// compatibility with the pre-provider Tooltip behaviour (no open delay).
const TooltipProviderContext = createContext<TooltipProviderValue>({
  delayDuration: 0,
  skipDelayDuration: 300,
});

export interface TooltipProviderProps {
  /** Subtree that shares the delay configuration. */
  children: ReactNode;
  /** Milliseconds to wait before opening on hover/focus. @default 700 */
  delayDuration?: number;
  /** Window after closing during which another tooltip opens with no delay. @default 300 */
  skipDelayDuration?: number;
}

export function TooltipProvider({
  children,
  delayDuration = 700,
  skipDelayDuration = 300,
}: TooltipProviderProps) {
  const latest = useRef(skipDelayDuration);
  latest.current = skipDelayDuration;
  const [group] = useState(() => createTooltipGroup({ skipDelayDuration: () => latest.current }));
  return (
    <TooltipProviderContext.Provider value={{ delayDuration, skipDelayDuration, group }}>
      {children}
    </TooltipProviderContext.Provider>
  );
}
TooltipProvider.displayName = "TooltipProvider";

/**
 * A new object on every render of the tooltip, so that every part under it renders again and
 * reads the controller afresh.
 */
interface TooltipContextValue {
  controller: TooltipController;
  refs: ReturnType<typeof useFloatingMenu>["refs"];
  floatingStyles: CSSProperties;
  arrowRef: MutableRefObject<HTMLElement | null>;
  arrowData: { x?: number; y?: number } | undefined;
  placement: string;
}

const TooltipContext = createContext<TooltipContextValue | null>(null);

function useTooltipContext(): TooltipContextValue {
  const ctx = useContext(TooltipContext);
  return requireRoot(ctx, "Tooltip");
}

export interface TooltipProps {
  /** TooltipTrigger / TooltipContent / TooltipArrow sub-components. */
  children: ReactNode;
  /** Milliseconds to wait before opening. Overrides the provider value. */
  delay?: number;
  /** Milliseconds to wait before closing after pointer leaves. @default 0 */
  closeDelay?: number;
  /** Preferred side of the trigger to position the tooltip on. @default "top" */
  side?: TooltipSide;
  /** Alignment along the chosen side. @default "center" */
  align?: TooltipAlign;
  /** Distance in pixels between trigger and content. @default 8 */
  offset?: number;
}

export function Tooltip({
  children,
  delay,
  closeDelay = 0,
  side = "top",
  align = "center",
  offset = 8,
}: TooltipProps) {
  const providerValue = useContext(TooltipProviderContext);
  const controller = useTooltip({
    delay: delay ?? providerValue.delayDuration,
    closeDelay,
    group: providerValue.group,
  });
  const arrowRef = useRef<HTMLElement | null>(null);

  const { refs, floatingStyles, middlewareData, placement } = useFloatingMenu({
    open: controller.isOpen(),
    placement: toPlacement(side, align),
    offsetPx: offset,
    collisionPadding: 8,
    arrowRef,
  });

  return (
    <TooltipContext.Provider
      value={{
        controller,
        refs,
        floatingStyles,
        arrowRef,
        arrowData: middlewareData.arrow,
        placement,
      }}
    >
      {children}
    </TooltipContext.Provider>
  );
}
Tooltip.displayName = "Tooltip";

export interface TooltipTriggerProps {
  /** Single child element the tooltip attaches to (hover/focus handlers are cloned onto it). */
  children: ReactNode;
}

export function TooltipTrigger({ children }: TooltipTriggerProps) {
  const { controller, refs } = useTooltipContext();
  return (
    <TooltipTriggerElement controller={controller} setReference={refs.setReference}>
      {children}
    </TooltipTriggerElement>
  );
}
TooltipTrigger.displayName = "TooltipTrigger";

export interface TooltipContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Tooltip text/content. */
  children: ReactNode;
}

export function TooltipContent({ children, style, ...props }: TooltipContentProps) {
  const { controller, refs, floatingStyles } = useTooltipContext();

  if (!controller.isOpen()) return null;

  return (
    <Portal>
      <div
        ref={refs.setFloating}
        {...domProps(controller.getContentProps(), {
          ...props,
          style: { ...floatingStyles, ...style },
        })}
      >
        {children}
      </div>
    </Portal>
  );
}
TooltipContent.displayName = "TooltipContent";

export interface TooltipArrowProps extends HTMLAttributes<HTMLSpanElement> {
  /** Arrow size in pixels. @default 8 */
  size?: number;
}

export function TooltipArrow({ size = 8, style, ...props }: TooltipArrowProps) {
  const { controller, arrowRef, arrowData, placement } = useTooltipContext();
  const side = placement.split("-")[0] as TooltipSide;
  const staticSide: TooltipSide = (
    { top: "bottom", right: "left", bottom: "top", left: "right" } as const
  )[side];

  return (
    <span
      ref={(el) => {
        arrowRef.current = el;
      }}
      {...domProps(controller.getArrowProps(), {
        ...props,
        style: {
          position: "absolute",
          width: size,
          height: size,
          background: "inherit",
          left: arrowData?.x != null ? `${arrowData.x}px` : undefined,
          top: arrowData?.y != null ? `${arrowData.y}px` : undefined,
          [staticSide]: `-${size / 2}px`,
          transform: "rotate(45deg)",
          ...style,
        },
      })}
    />
  );
}
TooltipArrow.displayName = "TooltipArrow";
