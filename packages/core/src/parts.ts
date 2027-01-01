/*
 * The elements of a component an application may ask for, so that it reaches for no class name of
 * ours: what scrolls around a node, a part of the shell, a picture, how far a sheet is pulled.
 */
import { partSelector } from "./dom";

const SHELL_PARTS = {
  nav: "nav",
  bar: "bar",
  main: "main",
  pane: "pane",
  dock: "dock",
  navItems: "navItems",
} as const;

/** A part of the AppShell `appShellPart` finds. */
export type AppShellPartName = keyof typeof SHELL_PARTS;

/** What scrolls around `node`: the viewport of the ScrollArea it is in, or the body of the Drawer. */
export function scrollViewportOf(node: Element): HTMLElement | null {
  const area = partSelector("scroll-area", "root");
  const around = node.closest<HTMLElement>(`${area}, ${partSelector("drawer", "body")}`);
  if (!around?.matches(area)) return around;
  return around.querySelector<HTMLElement>(partSelector("scroll-area", "viewport"));
}

/** Every element of one part of the AppShell in `root` (the page), in its order: all the panes. */
export function appShellParts(name: AppShellPartName, root?: ParentNode): HTMLElement[] {
  const within = root ?? (typeof document === "undefined" ? undefined : document);
  const selector = partSelector("app-shell", SHELL_PARTS[name]);
  return Array.from(within?.querySelectorAll<HTMLElement>(selector) ?? []);
}

/** One part of the AppShell in `root` (the page): the first, or `null` for none. */
export function appShellPart(name: AppShellPartName, root?: ParentNode): HTMLElement | null {
  return appShellParts(name, root)[0] ?? null;
}

/** The frame or the picture of the Image `node` is, is in, or holds first. */
export function imagePart(node: Element, part: "frame" | "picture"): HTMLElement | null {
  const root = partSelector("image", "root");
  const frame = node.closest<HTMLElement>(root) ?? node.querySelector<HTMLElement>(root);
  return part === "frame"
    ? frame
    : (frame?.querySelector<HTMLElement>(partSelector("image", "picture")) ?? null);
}

/** How far down a finger has pulled the Drawer or sheet `node` is in, in pixels; 0 at rest. */
export function sheetDrag(node: Element): number {
  for (let at: Element | null = node; at; at = at.parentElement) {
    const pulled = (at as HTMLElement).style?.getPropertyValue("--wui-sheet-drag");
    if (pulled) return Number.parseFloat(pulled) || 0;
  }
  return 0;
}
