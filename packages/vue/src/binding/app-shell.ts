/*
 * What the shell around a component tells it, for an application's own components: which layout it
 * has, how much room there is, whether the dock has stepped aside.
 */
import type { AppShellController, AppShellFacts } from "@weiui/core";
import { type ComputedRef, computed, onScopeDispose, shallowRef } from "vue";
import { AppShellContext } from "../AppShell/AppShell";

/** What `useAppShell()` gives: each fact of the shell as a ref, and the way to call its dock back. */
export type UseAppShellReturn = {
  readonly [Fact in keyof AppShellFacts]: ComputedRef<AppShellFacts[Fact]>;
} & Pick<AppShellController, "showDock">;

/**
 * The `AppShell` around the calling component: its `layout`, whether the pointer is a finger
 * (`touch`), how wide the window, the content and the top pane are (`width`, as the last of its
 * steps each has passed), `solo`, the items its navigation has no room for (`folded`), whether a
 * phone's dock has stepped aside (`dockHidden`), how the places of the page are drawn (`index`),
 * what a pane has taken the place of (`covered`, and `cover`, the level of that pane), and
 * `showDock()`, which brings the dock back. Each is a ref of its own, which changes only as that
 * fact does.
 */
export function useAppShell(): UseAppShellReturn {
  const { controller } = AppShellContext.use("useAppShell()");
  const facts = shallowRef(controller.getFacts());
  onScopeDispose(
    controller.watchFacts(() => {
      facts.value = controller.getFacts();
    }),
  );
  return {
    layout: computed(() => facts.value.layout),
    touch: computed(() => facts.value.touch),
    width: computed(() => facts.value.width),
    solo: computed(() => facts.value.solo),
    folded: computed(() => facts.value.folded),
    dockHidden: computed(() => facts.value.dockHidden),
    index: computed(() => facts.value.index),
    covered: computed(() => facts.value.covered),
    cover: computed(() => facts.value.cover),
    showDock: controller.showDock,
  };
}
