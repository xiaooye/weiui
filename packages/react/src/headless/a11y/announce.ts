import { announceOnPage } from "@weiui/core";

/**
 * Says `message` through the page's own live region of `priority` (Core's `announceOnPage`): made
 * on first use, it says the words a frame later; already on the page, at once.
 */
export function announce(message: string, priority: "polite" | "assertive" = "polite"): void {
  if (typeof document === "undefined") return;
  announceOnPage(document, message, priority);
}
