import {
  createTabsController,
  type TabsActivationMode,
  type TabsController,
  type TabsOrientation,
} from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseTabsOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The tab selected at first, when the tabs hold their own state. */
  defaultValue?: string;
  /** The selected tab, when the owner holds the state. */
  value?: string;
  /** Called with the tab an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** How the tabs are laid out, which the arrow keys follow. @default "horizontal" */
  orientation?: TabsOrientation;
  /** Whether the arrow keys wrap from the last tab to the first and back. @default true */
  loop?: boolean;
  /** Whether a tab is selected as focus reaches it, or only when activated. @default "automatic" */
  activationMode?: TabsActivationMode;
  /** What the tabs show is elsewhere on the page: they name no panel of their own. @default false */
  detached?: boolean;
}

/**
 * Core's tabs, bound to the calling component: the component renders again when the tabs change,
 * and the controller always reads the options of the latest render.
 */
export function useTabs(options: UseTabsOptions): TabsController {
  const generatedId = useId("tabs");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Tabs", options, [["value", "onValueChange"]]);
  const [controller] = useCoreController(() =>
    createTabsController({
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      onValueChange: (next) => latest.current.onValueChange?.(next),
      orientation: () => latest.current.orientation ?? "horizontal",
      loop: () => latest.current.loop ?? true,
      activationMode: () => latest.current.activationMode ?? "automatic",
      detached: () => latest.current.detached ?? false,
    }),
  );
  return controller;
}
