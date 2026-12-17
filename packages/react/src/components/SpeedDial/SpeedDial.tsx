"use client";
import { forwardRef, type ReactNode, useMemo, useRef } from "react";
import { useMenuShown, useSpeedDial } from "../../headless/components/SpeedDial/use-speed-dial";
import { useOutsidePress } from "../../headless/hooks/use-outside-press";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { cn } from "../../utils/cn";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../Tooltip";

export interface SpeedDialAction {
  id: string;
  icon: ReactNode;
  label: string;
  onClick?: () => void;
}

export type SpeedDialDirection = "up" | "down" | "left" | "right";
export type SpeedDialTrigger = "click" | "hover";

export interface SpeedDialProps {
  /** Action items revealed when the speed dial is opened. */
  actions: SpeedDialAction[];
  /** Icon shown on the trigger button. @default "+" */
  icon?: ReactNode;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
  /** Accessible label for the trigger. @default "Speed dial" */
  label?: string;
  /** Side that actions fly out. @default "up" */
  direction?: SpeedDialDirection;
  /** Whether to open on click or hover. @default "click" */
  trigger?: SpeedDialTrigger;
}

const OPPOSITE_SIDE: Record<SpeedDialDirection, "top" | "right" | "bottom" | "left"> = {
  up: "left",
  down: "left",
  left: "top",
  right: "top",
};

export const SpeedDial = forwardRef<HTMLDivElement, SpeedDialProps>(
  (
    { actions, icon = "+", className, label = "Speed dial", direction = "up", trigger = "click" },
    ref,
  ) => {
    const controller = useSpeedDial({ label, direction, trigger });
    const isOpen = controller.isOpen();
    const rootRef = useRef<HTMLDivElement | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const setRootRef = useMemo(() => mergeRefs<HTMLDivElement>(rootRef, ref), [ref]);

    useOutsidePress(rootRef, controller, isOpen);
    useMenuShown(menuRef, controller, isOpen);

    const tooltipSide = OPPOSITE_SIDE[direction];

    return (
      <TooltipProvider delayDuration={0}>
        <div
          ref={setRootRef}
          {...domProps(controller.getRootProps())}
          className={cn("wui-speed-dial", `wui-speed-dial--${direction}`, className)}
        >
          <button {...domProps(controller.getTriggerProps())} className="wui-speed-dial__trigger">
            {icon}
          </button>
          {isOpen && (
            <div
              ref={menuRef}
              {...domProps(controller.getMenuProps())}
              className="wui-speed-dial__menu"
            >
              {actions.map((action, i) => (
                <Tooltip key={action.id} side={tooltipSide}>
                  {/* The tooltip points at the span around the button: the wrapper carries the
                   * tooltip's props, and the button keeps its own. */}
                  <TooltipTrigger>
                    <span className="wui-speed-dial__action-wrap">
                      <button
                        {...domProps(controller.getActionProps(i, action.label), {
                          onClick: () => action.onClick?.(),
                        })}
                        className="wui-speed-dial__action"
                      >
                        {action.icon}
                      </button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent className="wui-speed-dial__tooltip">
                    {action.label}
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          )}
        </div>
      </TooltipProvider>
    );
  },
);
SpeedDial.displayName = "SpeedDial";
