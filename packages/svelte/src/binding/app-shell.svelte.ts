/*
 * What the shell around a component tells it, for an application's own components: which layout it
 * has, how much room there is, whether the dock has stepped aside.
 */
import type { AppShellController, AppShellFacts } from "@weiui/core";
import { untrack } from "svelte";
import { AppShellContext } from "../components/AppShell/context.ts";

/** What `useAppShell()` gives: the facts of the shell, and the way to call its dock back. */
export type UseAppShellReturn = AppShellFacts & Pick<AppShellController, "showDock">;

/**
 * The `AppShell` around the calling component: its `layout`, whether the pointer is a finger
 * (`touch`), how wide the window, the content and the top pane are (`width`, as the last of its
 * steps each has passed), `solo`, the items its navigation has no room for (`folded`), whether a
 * phone's dock has stepped aside (`dockHidden`), how the places of the page are drawn (`index`),
 * what a pane has taken the place of (`covered`, and `cover`, the level of that pane), and
 * `showDock()`, which brings the dock back. Read each from what it returns (`shell.layout`), rather
 * than taking that apart: what reads one follows it.
 */
export function useAppShell(): UseAppShellReturn {
  const { controller } = AppShellContext.get("useAppShell()");
  let facts = $state.raw(controller.getFacts());
  const layout = $derived(facts.layout);
  const touch = $derived(facts.touch);
  const width = $derived(facts.width);
  const solo = $derived(facts.solo);
  const folded = $derived(facts.folded);
  const dockHidden = $derived(facts.dockHidden);
  const index = $derived(facts.index);
  const covered = $derived(facts.covered);
  const cover = $derived(facts.cover);
  $effect(() =>
    untrack(() => {
      const look = () => {
        facts = controller.getFacts();
      };
      look();
      return controller.watchFacts(look);
    }),
  );
  return {
    get layout() {
      return layout;
    },
    get touch() {
      return touch;
    },
    get width() {
      return width;
    },
    get solo() {
      return solo;
    },
    get folded() {
      return folded;
    },
    get dockHidden() {
      return dockHidden;
    },
    get index() {
      return index;
    },
    get covered() {
      return covered;
    },
    get cover() {
      return cover;
    },
    showDock: controller.showDock,
  };
}
