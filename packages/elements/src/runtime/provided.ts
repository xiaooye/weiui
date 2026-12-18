/*
 * What a provider gives the components in other runtimes, read from the page by an element: the
 * language and direction of the nearest element that says them, reduced motion, the platform.
 */

/** The language of the nearest element around `node` that has one. */
export const locale = (node: Element): string =>
  node.closest("[lang]")?.getAttribute("lang") || "en-US";

/** The direction of the nearest element around `node` that says one. */
export const dir = (node: Element): "ltr" | "rtl" =>
  node.closest("[dir]")?.getAttribute("dir") === "rtl" ? "rtl" : "ltr";

/** Whether the reader asked for reduced motion. */
export const reducedMotion = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The platform's family, for its keyboard shortcuts. */
export const platform = (): "apple" | "other" =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform)
    ? "apple"
    : "other";
