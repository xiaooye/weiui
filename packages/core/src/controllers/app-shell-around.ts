/*
 * What is known on a page of its shells: which of them an element is in, where the lanes of the list
 * in each one's content end, and how much of the way of a view was not its reader's. Apart from the
 * shell itself, which a list or a view then need not load.
 */
import type { AppShellLanes } from "../app-shell-layout";
import { partSelector, readDirection } from "../dom";
import type { AppShellController } from "./app-shell";

const part = (name: string) => partSelector("app-shell", name);

/** The shells on the page, by the element of each. */
const shells = /* @__PURE__ */ new WeakMap<Element, AppShellController>();
/** The lanes of the list in each shell's content, by the element of that content. */
const lanesOf = /* @__PURE__ */ new WeakMap<Element, () => AppShellLanes>();

/** The shell `node` is in: for a page without a runtime's `useAppShell()`. */
export function appShellAround(node: Element | null | undefined): AppShellController | undefined {
  const root = node?.closest(part("root"));
  return root ? shells.get(root) : undefined;
}

/** Has what is inside `root` find its shell. Returns what ends it. */
export function keepShell(root: Element, shell: AppShellController): () => void {
  shells.set(root, shell);
  return () => {
    shells.delete(root);
  };
}

/** How far each view that scrolls has been moved by the page itself, in pixels, in all. */
const moves = /* @__PURE__ */ new WeakMap<Element, number>();
export const movedBy = (view: Element): number => moves.get(view) ?? 0;
/** The page moved `view` by itself, to where its reader is to be: a dock that they see stays. */
export const noteMove = (view: Element, distance: number) =>
  void moves.set(view, movedBy(view) + distance);

/** Where the lanes of the list in `main` end, from the start of it, while it has one. */
export function lanesIn(main: Element): AppShellLanes | undefined {
  return lanesOf.get(main)?.();
}

/**
 * Tells the shell around `list` where its lanes end, each from the start of the list, and how much
 * room is between two: a pane that opens over the content leaves whole lanes in sight. Without
 * `lanes`, that the list has gone. For a list to call as it is laid out.
 */
export function reportLanes(list: Element | null, lanes?: AppShellLanes): void {
  const main = list?.closest(part("main"));
  if (!list || !main) return;
  const known = lanesOf.get(main);
  if (lanes === undefined) {
    if (!lanesOf.delete(main)) return;
  } else {
    // Where the list stands is read once, when a pane asks: most pages never open one.
    let read: AppShellLanes | undefined;
    lanesOf.set(main, () => {
      if (read === undefined) {
        const around = main.getBoundingClientRect();
        const own = list.getBoundingClientRect();
        const before =
          readDirection(main) === "rtl" ? around.right - own.right : own.left - around.left;
        read = { ends: lanes.ends.map((end) => end + before), gap: lanes.gap };
      }
      return read;
    });
  }
  // Only overlapping panes snap to lanes. Others will read the saved edges when they open.
  // In particular, don't force layout halfway through a page's unmount.
  const shell = appShellAround(main);
  if (!shell) return;
  const { pane, over } = shell.getState();
  if (pane !== "look" && pane !== "side" && over !== "look" && over !== "side") return;
  const now = lanesIn(main);
  const last = known?.();
  if (now && last?.gap === now.gap && String(last.ends) === String(now.ends)) return;
  shell.refresh();
}
