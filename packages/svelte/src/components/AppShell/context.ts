// Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated d6ff77be6fd2ac37
import type { AppShellController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What AppShell shares with its parts. */
export const AppShellContext = defineContext<CoreBinding<AppShellController>>("AppShell");

/** What AppShellIndex gives the parts inside it. */
export const AppShellIndexContext = defineContext<{ readonly presentation: "auto" | "row" }>(
  "AppShellIndex",
);
