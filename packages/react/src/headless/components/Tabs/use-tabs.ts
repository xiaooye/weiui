import { createTabsController, type TabsController } from "@weiui/core";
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
    }),
  );
  return controller;
}
