// Generated from packages/core/src/blueprint/components/tooltip.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated b99247a76be2d1d4
"use client";
import { afterExit, type TooltipController } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTooltip } from "../../headless/components/Tooltip/use-tooltip";
import { useOverlayNameRef, useTooltipTriggerRef } from "../../headless/hooks/use-diagnostics";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { PopupPortal, usePortalTarget } from "../../headless/utils/popup-portal";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";
import { TooltipProviderContext } from "../TooltipProvider/TooltipProvider";

/** What Tooltip gives its parts: a new object each render, so that each reads the controller afresh. */
const TooltipContext = /* @__PURE__ */ createContext<{
  readonly controller: TooltipController;
  readonly side: "top" | "bottom" | "start" | "end" | "left" | "right";
  readonly align: "start" | "center" | "end";
  readonly offset: number;
} | null>(null);

export interface TooltipProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * Milliseconds between the ask to open (hover, focus) and the opening. While it is nothing, the
   * group's (`group.openDelay()`), else none.
   */
  openDelay?: number;
  /**
   * Milliseconds between the ask to close (leave, blur) and the closing: the time a pointer has to
   * cross from the trigger onto the tooltip, which stays while it is hovered (WCAG 1.4.13).
   */
  closeDelay?: number;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** Whether it starts open, while no owner holds its state. */
  defaultOpen?: boolean;
  /** The side of its trigger it opens on; `start` and `end` follow the writing direction. */
  side?: "top" | "bottom" | "start" | "end" | "left" | "right";
  /** Where it lines up along that side. */
  align?: "start" | "center" | "end";
  /** The gap between the trigger and it, in pixels. */
  offset?: number;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Its content, or a function of what it gives its content. */
  children?: ReactNode | ((scope: { open: ReturnType<TooltipController["isOpen"]> }) => ReactNode);
}

export const Tooltip = /* @__PURE__ */ Object.assign(
  function Tooltip({
    openDelay,
    closeDelay = 150,
    open,
    defaultOpen = false,
    side = "top",
    align = "center",
    offset = 8,
    onOpenChange,
    children,
    ...rest
  }: TooltipProps) {
    const tooltipProvider = useContext(TooltipProviderContext);
    const controller = useTooltip({
      id: rest.id,
      openDelay,
      closeDelay,
      open,
      defaultOpen,
      onOpenChange,
      group: tooltipProvider?.controller,
    });
    const content =
      typeof children === "function" ? children({ open: controller.isOpen() }) : children;
    return (
      <TooltipContext.Provider value={{ controller, side: side, align: align, offset: offset }}>
        {content}
      </TooltipContext.Provider>
    );
  },
  { displayName: "Tooltip" },
);

/**
 * The element the tooltip describes: the consumer's own single child (a button, a link), which
 * takes the trigger's props.
 */
export interface TooltipTriggerProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Element or visible content that receives the tooltip interaction. */
  children?: ReactNode;
}

/**
 * The element the tooltip describes: the consumer's own single child (a button, a link), which
 * takes the trigger's props.
 */
export const TooltipTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, TooltipTriggerProps>(function TooltipTrigger(
    { "aria-describedby": attrAriaDescribedby, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(TooltipContext), "Tooltip", "TooltipTrigger");
    const controller = root.controller;
    const triggerRef = useTooltipTriggerRef<HTMLElement>(ref);
    return (
      <Slot
        ref={triggerRef}
        {...domProps<ComponentPropsWithoutRef<"div">>(
          controller.getTriggerProps({ describedBy: attrAriaDescribedby }),
          rest,
        )}
        className={className}
      >
        {children}
      </Slot>
    );
  }),
  { displayName: "TooltipTrigger" },
);

export interface TooltipContentProps
  extends Omit<ComponentPropsWithoutRef<"span">, "asChild" | "children" | "inline" | "to"> {
  /**
   * Where the open content is rendered (a CSS selector) where the browser has no top layer for it.
   * In the top layer it is rendered where it is written.
   */
  to?: string;
  /** Render the open content where it is written instead of moving it to `to`. */
  inline?: boolean;
  /** Content displayed in the tooltip. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const TooltipContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, TooltipContentProps>(function TooltipContent(
    { to = "body", inline = false, asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(TooltipContext), "Tooltip", "TooltipContent");
    const controller = root.controller;
    const [localOpened, setLocalOpened] = useState(controller.isOpen());
    const contentRef = useRef<HTMLSpanElement>(null);
    const portalTarget = usePortalTarget(to, inline);
    const shown = controller.isOpen() && portalTarget !== undefined;
    const { native } = useOverlayLayer(contentRef, shown, {
      anchored: true,
      measure: true,
      side: root.side,
      align: root.align,
      offset: root.offset,
    });
    const effect0 = Boolean(controller.isOpen());
    const effect0Was = useRef(effect0);
    useEffect(() => {
      const was = effect0Was.current;
      effect0Was.current = effect0;
      if (!effect0 || was) return;
      setLocalOpened(true);
    }, [effect0]);
    const effect1 = localOpened && !controller.isOpen();
    useEffect(() => {
      if (!effect1) return undefined;
      const release: unknown = afterExit(contentRef.current, () => setLocalOpened(false));
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect1]);
    const setRef = useMemo(() => mergeRefs<HTMLSpanElement>(ref, contentRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLSpanElement>("Tooltip", undefined, setRef);
    if (!(controller.isOpen() || localOpened)) return null;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"span">>(controller.getContentProps(), rest),
      className: cn("wui-tooltip__content", className),
    } as const;
    return (
      <PopupPortal layer={{ native: native || portalTarget === null, container: portalTarget }}>
        {asChild ? (
          <Slot ref={overlayNameRef} {...elementProps}>
            {children}
          </Slot>
        ) : (
          <span ref={overlayNameRef} {...elementProps}>
            {children}
          </span>
        )}
      </PopupPortal>
    );
  }),
  { displayName: "TooltipContent" },
);

/** An arrow on the edge that faces the trigger, pointing at its middle. */
export interface TooltipArrowProps
  extends Omit<ComponentPropsWithoutRef<"span">, "children" | "size"> {
  /** Its size, in pixels. */
  size?: number;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** An arrow on the edge that faces the trigger, pointing at its middle. */
export const TooltipArrow = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, TooltipArrowProps>(function TooltipArrow(
    { size = 8, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(TooltipContext), "Tooltip", "TooltipArrow");
    const controller = root.controller;
    return (
      <span
        ref={ref}
        {...domProps<
          ComponentPropsWithoutRef<"span"> & Record<`data-${string}`, string | number | undefined>
        >(controller.getArrowProps(), { ...rest, "data-arrow-size": size })}
        className={cn("wui-tooltip__arrow", className)}
      />
    );
  }),
  { displayName: "TooltipArrow" },
);
