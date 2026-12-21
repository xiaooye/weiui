"use client";

import { toast } from "@weiui/react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Clears the global toast store whenever the pathname changes so
 * notifications raised on one route do not linger after navigation.
 */
export function RouteToastReset() {
  const pathname = usePathname();
  // biome-ignore lint/correctness/useExhaustiveDependencies: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  useEffect(() => {
    toast.dismiss();
  }, [pathname]);
  return null;
}
