// Generated from packages/core/src/blueprint/components/speed-dial.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 230ccabc47c43727
"use client";
import {
  type SpeedDialController,
  type SpeedDialDirection,
  type SpeedDialTriggerMode,
  speedDialMenuSide,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useSpeedDial } from "../../headless/components/SpeedDial/use-speed-dial";
import { useAccessibleNameRef, useOverlayNameRef } from "../../headless/hooks/use-diagnostics";
import { useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { createItemIndex } from "../../headless/utils/items";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** What SpeedDial gives its parts: a new object each render, so that each reads the controller afresh. */
const SpeedDialContext = /* @__PURE__ */ createContext<{
  readonly controller: SpeedDialController;
  readonly trigger: RefObject<HTMLButtonElement | null>;
  readonly direction: SpeedDialDirection;
} | null>(null);

/** A SpeedDialAction's place among SpeedDialMenu's SpeedDialAction parts. */
const SpeedDialActionPlaces = /* @__PURE__ */ createItemIndex("SpeedDialMenu");

/** The dial: its trigger, then its menu of the actions in its default slot. */
export interface SpeedDialProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "closeDelay"
    | "defaultOpen"
    | "direction"
    | "icon"
    | "label"
    | "onInteractOutside"
    | "onOpenChange"
    | "open"
    | "trigger"
  > {
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** The accessible name of the dial and of its menu of actions. */
  label?: string;
  direction?: SpeedDialDirection;
  trigger?: SpeedDialTriggerMode;
  /**
   * Milliseconds the dial stays open after the pointer leaves it, when it opens on hover: a grace
   * period for a pointer that strays and comes back.
   */
  closeDelay?: number;
  /**
   * Called when a press lands outside the dial (its trigger and its menu). Call
   * `event.preventDefault()` to keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** The SpeedDialMenu and associated action parts. */
  children?: ReactNode;
}

/** The dial: its trigger, then its menu of the actions in its default slot. */
export const SpeedDial = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SpeedDialProps>(function SpeedDial(
    {
      open,
      defaultOpen = false,
      label,
      direction = "up",
      trigger = "click",
      closeDelay = 200,
      onInteractOutside,
      onOpenChange,
      icon,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const triggerRef = useRef<HTMLButtonElement>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const controller = useSpeedDial({
      id: rest.id,
      open,
      defaultOpen,
      onOpenChange,
      label,
      direction,
      trigger,
      closeDelay,
    });
    useOutsidePress([rootRef], controller, controller.isOpen(), onInteractOutside, "release");
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, rootRef), [ref]);
    return (
      <SpeedDialContext.Provider value={{ controller, trigger: triggerRef, direction: direction }}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn(
            "wui-speed-dial",
            direction !== undefined && `wui-speed-dial--${direction}`,
            className,
          )}
        >
          <button
            ref={triggerRef}
            {...domProps<ComponentPropsWithoutRef<"button">>(controller.getTriggerProps())}
            className="wui-speed-dial__trigger"
          >
            {icon ?? "+"}
          </button>
          <SpeedDialMenu>{children}</SpeedDialMenu>
        </div>
      </SpeedDialContext.Provider>
    );
  }),
  { displayName: "SpeedDial" },
);

/** The menu of actions, shown while the dial is open; the dial renders it. */
export interface SpeedDialMenuProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** SpeedDialAction parts displayed when the dial is expanded. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** The menu of actions, shown while the dial is open; the dial renders it. */
export const SpeedDialMenu = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SpeedDialMenuProps>(function SpeedDialMenu(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SpeedDialContext), "SpeedDial", "SpeedDialMenu");
    const controller = root.controller;
    const menuRef = useRef<HTMLDivElement>(null);
    const triggerRef = root.trigger;
    useOverlayLayer(menuRef, controller.isOpen(), {
      anchor: triggerRef,
      measure: true,
      side: speedDialMenuSide(root.direction),
      align: "center",
      onDismiss: () => controller.close(),
    });
    const effect0 = controller.isOpen();
    useEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = controller.menuShown(menuRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect0]);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, menuRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDivElement>("SpeedDial", undefined, setRef);
    const content = children;
    const { nodes: numbered } = SpeedDialActionPlaces.number(content, [SpeedDialAction]);
    if (!controller.isOpen()) return null;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getMenuProps(), rest),
      className: cn("wui-speed-dial__menu", className),
    } as const;
    return asChild ? (
      <Slot ref={overlayNameRef} {...elementProps}>
        {numbered}
      </Slot>
    ) : (
      <div ref={overlayNameRef} {...elementProps}>
        {numbered}
      </div>
    );
  }),
  { displayName: "SpeedDialMenu" },
);

/** An action: a menu item named by its label, its icon in its default slot. */
export interface SpeedDialActionProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children" | "label"> {
  /** Its name. */
  label: string;
  /** Custom visible content of the dial action. */
  children?: ReactNode;
}

/** An action: a menu item named by its label, its icon in its default slot. */
export const SpeedDialAction = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, SpeedDialActionProps>(function SpeedDialAction(
    { label, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(SpeedDialContext), "SpeedDial", "SpeedDialAction");
    const controller = root.controller;
    const index = SpeedDialActionPlaces.useIndex("SpeedDialAction");
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("SpeedDialAction", false, ref);
    return (
      <span className="wui-speed-dial__action-wrap">
        <button
          ref={nameRef}
          {...domProps<ComponentPropsWithoutRef<"button">>(
            controller.getActionProps(index, label),
            { title: label, ...rest },
          )}
          className={cn("wui-speed-dial__action", className)}
        >
          {children}
        </button>
      </span>
    );
  }),
  { displayName: "SpeedDialAction" },
);
