// Generated from packages/core/src/blueprint/components/tooltip-provider.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 8d3ce3d3afd27975
"use client";
import type { TooltipGroupController } from "@weiui/core";
import { createContext, type ReactNode } from "react";
import { useTooltipGroup } from "../../headless/components/TooltipProvider/use-tooltip-group";

/** What TooltipProvider gives its parts: a new object each render, so that each reads the controller afresh. */
export const TooltipProviderContext = /* @__PURE__ */ createContext<{
  readonly controller: TooltipGroupController;
} | null>(null);

/**
 * Tooltips that share an open delay and a warm-up: once one has shown, the next opens at once.
 * Every Tooltip inside it belongs to its group.
 */
export interface TooltipProviderProps {
  /**
   * Milliseconds a tooltip of the group waits before it opens, where it gives no delay of its own.
   */
  openDelay?: number;
  /** Milliseconds after the last tooltip closed in which the next opens at once. */
  skipDelayDuration?: number;
  /** Descendants that share the configured tooltip delay. */
  children?: ReactNode;
}

/**
 * Tooltips that share an open delay and a warm-up: once one has shown, the next opens at once.
 * Every Tooltip inside it belongs to its group.
 */
export const TooltipProvider = /* @__PURE__ */ Object.assign(
  function TooltipProvider({
    openDelay = 700,
    skipDelayDuration = 300,
    children,
  }: TooltipProviderProps) {
    const controller = useTooltipGroup({ openDelay, skipDelayDuration });
    return (
      <TooltipProviderContext.Provider value={{ controller }}>
        {children}
      </TooltipProviderContext.Provider>
    );
  },
  { displayName: "TooltipProvider" },
);
