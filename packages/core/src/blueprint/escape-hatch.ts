/*
 * What the blueprint format does not express, in one list that is meant only to shrink: each
 * entry is either a fragment (hand-written code of each runtime's own, for one part, that a
 * blueprint names with `fragments` or `fragment(...)`), or a component that stays wholly
 * hand-written in every runtime. An entry comes out when Core or the format grows what it needs;
 * the generators fail on a fragment a blueprint names that is not listed here, and on a fragment
 * file of a runtime's that no blueprint names.
 *
 * `status: "in use"` entries are named by a blueprint, or hand-written, today. `"predicted"`
 * entries were what the React sources showed the remaining components would need; since
 * 2026-12-17 none is left: measurement, focus after a render, recursion, richer collection,
 * registration, effects and presets in the format took them (docs/design/blueprints.md, §3–4).
 */

export interface EscapeHatch {
  /** The component it serves. */
  readonly component: string;
  /** A fragment's name (`<component>-<what>`), or `null` for a wholly hand-written component. */
  readonly fragment: string | null;
  readonly status: "in use" | "predicted";
  /** What it does that a blueprint cannot say. */
  readonly why: string;
  /** What would remove it: the Core method or format construct it waits for. */
  readonly until: string;
}

export const escapeHatches: readonly EscapeHatch[] = [
  // Wholly hand-written, for good: each is a runtime's own, or an integration of one runtime's.
  {
    component: "Portal",
    fragment: null,
    status: "in use",
    why: "A runtime primitive, not a component: `layer.portal` (with the `to` and `inline` props of `PORTAL_PROPS`) is the blueprint's word for it.",
    until: "Never: it is each runtime's own.",
  },
  {
    component: "WeiUIProvider",
    fragment: null,
    status: "in use",
    why: "A runtime primitive, not a component: it hands locale, direction, strings, motion, platform and the page's announcer to every part below it through the runtime's own context (`provided(...)` in a blueprint reads it), and renders no element.",
    until: "Never: it is each runtime's own binding of Core's environment.",
  },
  {
    component: "AiProvider",
    fragment: null,
    status: "in use",
    why: 'A runtime primitive, as WeiUIProvider is: it hands the AI components their scheduler, strings and announcer (`provider: "ai"` in a blueprint reads it).',
    until: "Never: it is each runtime's own binding of Core's AI environment.",
  },
  {
    component: "Chart",
    fragment: null,
    status: "in use",
    why: "A Recharts integration, React only by design.",
    until: "Never: an isolated ecosystem integration.",
  },
  {
    component: "DataTable",
    fragment: null,
    status: "in use",
    why: "A TanStack Table and Virtual integration, React only by design.",
    until: "Never: an isolated ecosystem integration.",
  },
  {
    component: "Editor",
    fragment: null,
    status: "in use",
    why: "A Tiptap integration, React only by design.",
    until: "Never: an isolated ecosystem integration.",
  },
];

/** The fragment names a blueprint may use. */
export const fragmentNames: ReadonlySet<string> = new Set(
  escapeHatches.flatMap((entry) => (entry.fragment === null ? [] : [entry.fragment])),
);
