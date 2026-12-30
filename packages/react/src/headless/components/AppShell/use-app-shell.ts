import {
  type AppShellBreakpoints,
  type AppShellController,
  type AppShellLayout,
  type AppShellWidths,
  createAppShellController,
} from "@weiui/core";
import { readEnvironment } from "@weiui/core/environment";
import { useLayoutEffect, useState } from "react";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useHydrated } from "../../hooks/use-hydrated";
import { useId } from "../../hooks/use-id";

export interface UseAppShellOptions {
  /** The shell's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /**
   * Puts the navigation, the row at the top and the dock away, for a video, a game, a book: a
   * `full` pane has the whole window then. @default false
   */
  solo?: boolean;
  /** Where one layout ends and the next begins, in pixels; those not given keep their default. */
  breakpoints?: Partial<AppShellBreakpoints>;
  /** The widths, in pixels, at which `width` changes for those who read it: at no other. */
  widthSteps?: Partial<AppShellWidths<readonly number[]>>;
  /** How far past its line, in pixels, a layout with more room is taken. @default 24 */
  hysteresis?: number;
  /**
   * How far, in pixels, the content of a phone is scrolled down before its dock steps aside, and up
   * before it is back: 56 and 14.
   */
  hideOnScroll?: { down?: number; up?: number };
  /** Whether an on-screen keyboard covers the end of the shell, or the shell ends above it. @default "cover" */
  keyboard?: "cover" | "avoid";
  /** The words of the link to the content, the first stop of the Tab key. Default: "Skip to content". */
  skipLabel?: string;
  /** Called with the layout as it becomes another one. */
  onLayoutChange?: (layout: AppShellLayout) => void;
}

/**
 * Core's application shell, bound to the calling component: it renders again when the shell takes
 * another layout, or a part of it comes or goes, and the controller always reads the options of the
 * latest render. Tell the controller of each part as it comes onto the page (`connect`, `placeMain`
 * …), in a layout effect.
 */
export function useAppShell(options: UseAppShellOptions = {}): AppShellController {
  const generatedId = useId("app-shell");
  const latest = useLatest(options);
  const text = useLocalizedOptions("appShell");
  const hydrated = useHydrated();
  const [controller] = useCoreController(() => {
    const shell = createAppShellController({
      ...text,
      id: options.id ?? generatedId,
      solo: () => latest.current.solo ?? false,
      breakpoints: () => latest.current.breakpoints,
      widthSteps: () => latest.current.widthSteps,
      hysteresis: () => latest.current.hysteresis ?? 24,
      hideOnScroll: () => latest.current.hideOnScroll,
      keyboard: () => latest.current.keyboard ?? "cover",
      skipLabel: () => latest.current.skipLabel,
      onLayoutChange: (layout) => latest.current.onLayoutChange?.(layout),
    });
    // A phone is not laid out as a desk first. Where someone waits to hear of the layout, it is
    // told as before, once the shell is on the page, and not in the middle of a render.
    if (hydrated && options.onLayoutChange === undefined)
      shell.resize({
        width: window.innerWidth,
        height: window.innerHeight,
        touch: readEnvironment("pointer") === "coarse",
      });
    return shell;
  });
  // It learns its layout as its parts come onto the page, which React's own subscription is too
  // late for: rendered again before the page is painted, no one sees the layout it began with.
  const [, show] = useState(controller.getState);
  useLayoutEffect(() => controller.subscribe(show), [controller]);
  return controller;
}
