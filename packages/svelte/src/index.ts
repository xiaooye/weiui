/*
 * `@weiui/svelte`: WeiUI's components for Svelte 5. Core (`@weiui/core`) owns their behavior,
 * state and accessibility; the components are generated from Core's blueprints
 * (`src/components`, by `scripts/generate.ts`) over this package's binding (`src/binding`), and
 * rendered with the classes of `@weiui/css`. Components ship as `.svelte` sources, compiled by the
 * consumer. The AI components are under `@weiui/svelte/ai`.
 */

export type {
  AppShellDockPull,
  AppShellPartName,
  At,
  GridAt,
  GridItemAt,
  LyricsLine,
  ReorderMove,
  RoomSize,
  ScrollPlace,
  SpacingInset,
  StackAt,
  StackItemAt,
} from "@weiui/core";
// The page's toasts are Core's: `toast()` adds one to the queue every `Toaster` shows.
export {
  appShellPart,
  appShellParts,
  formatClock,
  imagePart,
  ROOM_SIZES,
  scrollViewportOf,
  sheetDrag,
  toast,
} from "@weiui/core";
export { type UseAppShellReturn, useAppShell } from "./binding/app-shell.svelte.ts";
export {
  bindController,
  type CoreBinding,
  partProps,
  type StateOf,
} from "./binding/core.svelte.ts";
export { default as Portal } from "./binding/Portal.svelte";
export type { Provided, WeiUIConfig } from "./binding/provider.svelte.ts";
export { default as WeiUIProvider } from "./binding/WeiUIProvider.svelte";
export * from "./components/index.ts";
