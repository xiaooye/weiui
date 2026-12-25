/*
 * What the shell around a component tells it, for an application's own components: which layout it
 * has, how much room there is, whether the dock has stepped aside. (`@weiui/react/headless` has the
 * hook that makes a shell.)
 */
import type { AppShellController, AppShellFacts } from "@weiui/core";
import { useContext, useLayoutEffect, useState } from "react";
import { AppShellContext } from "../components/AppShell/AppShell";
import { requireRoot } from "../headless/utils/diagnostics";

/** What `useAppShell()` gives: the facts of the shell, and the way to call its dock back. */
export type UseAppShellReturn = AppShellFacts & Pick<AppShellController, "showDock">;

/** The facts of a shell, each noted as it is read. */
function readerOf(controller: AppShellController) {
  const read = new Map<keyof AppShellFacts, unknown>();
  const fact = <Fact extends keyof AppShellFacts>(name: Fact): AppShellFacts[Fact] => {
    const value = controller.getFacts()[name];
    read.set(name, value);
    return value;
  };
  const shell: UseAppShellReturn = {
    get layout() {
      return fact("layout");
    },
    get touch() {
      return fact("touch");
    },
    get width() {
      return fact("width");
    },
    get solo() {
      return fact("solo");
    },
    get folded() {
      return fact("folded");
    },
    get dockHidden() {
      return fact("dockHidden");
    },
    get index() {
      return fact("index");
    },
    get covered() {
      return fact("covered");
    },
    get cover() {
      return fact("cover");
    },
    showDock: controller.showDock,
  };
  return {
    shell,
    /** Whether something it was read for is no longer so. */
    isStale: () => {
      const now = controller.getFacts();
      return [...read].some(([name, value]) => !Object.is(now[name], value));
    },
  };
}

/**
 * The `AppShell` around the calling component: its `layout`, whether the pointer is a finger
 * (`touch`), how wide the window, the content and the top pane are (`width`, as the last of its
 * steps each has passed), `solo`, the items its navigation has no room for (`folded`), whether a
 * phone's dock has stepped aside (`dockHidden`), how the places of the page are drawn (`index`),
 * what a pane has taken the place of (`covered`, and `cover`, the level of that pane), and
 * `showDock()`, which brings the dock back. The component renders again only as something it has
 * read changes.
 */
export function useAppShell(): UseAppShellReturn {
  const { controller } = requireRoot(useContext(AppShellContext), "AppShell", "useAppShell()");
  const [reader, renew] = useState(() => readerOf(controller));
  // The shell learns its layout as it comes onto the page, before the page is painted: so does this.
  useLayoutEffect(() => {
    const look = () => {
      if (reader.isStale()) renew(readerOf(controller));
    };
    look();
    return controller.watchFacts(look);
  }, [controller, reader]);
  return reader.shell;
}
