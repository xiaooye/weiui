"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useHydrated } from "../../headless/hooks/use-hydrated";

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
  if (disabled) return <>{children}</>;
  const target = hydrated ? (container ?? document.body) : null;
  if (!target) return null;
  return createPortal(children, target);
}
Portal.displayName = "Portal";
