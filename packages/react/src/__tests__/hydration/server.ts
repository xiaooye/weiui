/*
 * The server, inside a test DOM: while `render` runs, the browser's globals are gone from
 * `globalThis` (as they are in Node), so code that asks `typeof window` takes its server branch.
 */

/** What a browser has and a server does not. */
const BROWSER_GLOBALS = [
  "window",
  "self",
  "document",
  "location",
  "history",
  "HTMLElement",
  "Element",
  "Node",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "getComputedStyle",
  "matchMedia",
  "customElements",
  "ResizeObserver",
  "MutationObserver",
  "IntersectionObserver",
  "localStorage",
  "sessionStorage",
];

/** Runs `render` with the browser's globals removed, and puts them back. */
export function asServer<Result>(render: () => Result): Result {
  const saved = new Map<string, PropertyDescriptor>();
  for (const name of BROWSER_GLOBALS) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    if (descriptor === undefined || descriptor.configurable !== true) continue;
    saved.set(name, descriptor);
    delete (globalThis as Record<string, unknown>)[name];
  }
  try {
    return render();
  } finally {
    for (const [name, descriptor] of saved) Object.defineProperty(globalThis, name, descriptor);
  }
}

/**
 * The components React has (`@weiui/core/registry`) that no behavior scenario mounts, so no
 * fixture hydrates them here, each with why.
 */
export const hydrationExclusions: Record<string, string> = {
  Avatar: "no behavior scenario or fixture renders it",
  AppShell: "no behavior scenario or fixture renders it",
  AppShellNotice: "no behavior scenario or fixture renders it",
  AvatarGroup: "no behavior scenario or fixture renders it",
  Chart: "an ecosystem integration on its own subpath, with no behavior scenario",
  DataTable: "an ecosystem integration on its own subpath, with no behavior scenario",
  Editor: "an ecosystem integration on its own subpath, with no behavior scenario",
  Form: "no behavior scenario of its own (the scenarios' form harness is a plain <form>)",
  GridItem: "a part of Grid, with no scenario of its own: hydrated inside Grid's fixture",
  Image: "no behavior scenario or fixture renders it",
  List: "no behavior scenario or fixture renders it",
  ListGroup: "no behavior scenario or fixture renders it",
  ListItem: "no behavior scenario or fixture renders it",
  Prose: "no behavior scenario or fixture renders it",
  ScrollArea: "no behavior scenario or fixture renders it",
  StackItem: "a part of Stack, with no scenario of its own: hydrated inside Stack's fixture",
  SidebarSubMenu:
    "a part of Sidebar, with no scenario of its own: hydrated inside Sidebar's fixture",
  Toaster: "the region Toast's fixture renders, with no scenario of its own: hydrated there",
  TooltipProvider: "no behavior scenario or fixture renders it",
  VirtualList: "no behavior scenario or fixture renders it",
};
