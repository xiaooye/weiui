"use client";

import { type CSSProperties, type ReactNode, useMemo } from "react";
import { createPortal } from "react-dom";
import { useHydrated } from "../../headless/hooks/use-hydrated";
import { Region, usePortalTheme } from "../../headless/utils/popup-portal";
import { Slot } from "../../headless/utils/slot";

export interface LocalThemeProps {
  children: ReactNode;
  /** Apply the region directly to one child instead of a new div. */
  asChild?: boolean;
  /** Defaults to dark for grey and black, light otherwise. */
  appearance?: "light" | "dark";
  surface?: "paper" | "sepia" | "grey" | "black";
  /** Surface brightness from 0 to 100, independent of the display. */
  brightness?: number;
  /** Additional warm tint from 0 to 100. */
  warmth?: number;
}

function percent(value: number, fallback: number) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback;
}

/** An independent color scheme, including portals opened within it. */
export function LocalTheme({
  children,
  asChild,
  surface = "paper",
  appearance = surface === "black" || surface === "grey" ? "dark" : "light",
  brightness = 50,
  warmth = 0,
}: LocalThemeProps) {
  const region = useMemo(() => {
    const light = percent(brightness, 50);
    const level = surface === "black" ? light / 2 : surface === "grey" ? 45 + light * 0.55 : light;
    return {
      className: `wui-local-theme wui-local-theme--${appearance}`,
      style: {
        "--wui-region-light": `${level}%`,
        "--wui-region-warm": `${(surface === "sepia" ? 8 : 0) + percent(warmth, 0) * 0.1}%`,
      } as CSSProperties,
    };
  }, [appearance, surface, brightness, warmth]);
  return (
    <Region.Provider value={region}>
      {asChild ? <Slot {...region}>{children}</Slot> : <div {...region}>{children}</div>}
    </Region.Provider>
  );
}

export interface PortalProps {
  /** Content rendered into the portal target. */
  children: ReactNode;
  /** Portal target element. @default document.body */
  container?: Element | null;
  /** Renders the content where it is written, not in the target. @default false */
  disabled?: boolean;
}

/**
 * Renders `children` into `container` (the body by default). On the server, and in the render that
 * hydrates its markup, a portal renders nothing (there is no page to put it in): its content comes
 * once the page is hydrated, so the two renders agree.
 */
export function Portal({ children, container, disabled = false }: PortalProps) {
  const hydrated = useHydrated();
  const content = usePortalTheme(children);
  if (disabled) return <>{children}</>;
  const target = hydrated ? (container ?? document.body) : null;
  if (!target) return null;
  return createPortal(content, target);
}
Portal.displayName = "Portal";
