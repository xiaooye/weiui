// Generated from packages/core/src/blueprint/components/command-palette.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 5691cc19ed1f3d13
import type { CommandPaletteController, CommandPaletteItem } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What CommandPalette shares with its parts. */
export const CommandPaletteContext =
  defineContext<CoreBinding<CommandPaletteController<CommandPaletteItem<string>>>>(
    "CommandPalette",
  );
