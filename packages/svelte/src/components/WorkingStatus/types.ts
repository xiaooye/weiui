// Generated from packages/core/src/blueprint/components/ai/working-status.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 2ee374bd1921e71b
import type { SvelteHTMLElements } from "svelte/elements";

export interface WorkingStatusProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "label"
    | "active"
    | "startedAt"
    | "showElapsed"
    | "remindEvery"
    | "minLabelInterval"
  > {
  /** What it is doing. */
  label?: string;
  active?: boolean;
  /** When the work started, in epoch milliseconds: the elapsed count starts there. */
  startedAt?: number;
  /** Whether the elapsed seconds show. */
  showElapsed?: boolean;
  /** Milliseconds of silence after which "Still working" is said; `0`: never. */
  remindEvery?: number;
  /** The least time, in milliseconds, between two labels shown. */
  minLabelInterval?: number;
}
