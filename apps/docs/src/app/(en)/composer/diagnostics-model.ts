/*
 * The design's accessibility diagnostics: what Core's `inspect` finds on the page, given to the
 * design's nodes. No check is made here — every judgement is Core's; this only decides which node
 * a problem belongs to, in which order they are listed, which field fixes one, and whether a result
 * still describes the document on screen.
 */
import {
  catalog,
  childrenOf,
  type DesignNode,
  type DiagnosticsHandoff,
  type Document,
  type Language,
} from "@weiui/composer-engine";
import { type DiagnosticCode, diagnosticDocsPath } from "@weiui/core";
import type { InspectedPart, InspectProblem } from "@weiui/core/inspect";
import { localizePath } from "../../../i18n/config";
import { editsText, nodeOf } from "./model";

/**
 * The code each kind of check of Core's `inspect` reports. Its keys are Core's own (`PartChecks`):
 * a check Core adds is a key missing here, and this does not compile until it has its code (and,
 * through `InspectCode`, its text in both dictionaries).
 */
export const CHECK_CODES = {
  overlay: "WUI102",
  name: "WUI103",
  label: "WUI104",
  trigger: "WUI108",
} as const satisfies Record<keyof InspectedPart["checks"], DiagnosticCode>;

/** Every code `inspect` reports. */
export type InspectCode = (typeof CHECK_CODES)[keyof typeof CHECK_CODES];
export const INSPECT_CODES: readonly InspectCode[] = Object.values(CHECK_CODES).sort();
export const isInspectCode = (code: string): code is InspectCode =>
  (INSPECT_CODES as readonly string[]).includes(code);

/** One problem of one node of the design. */
export interface Diagnostic {
  nodeId: string;
  code: string;
  /** The component and its part as Core names them (`Button`, `root`). */
  component: string;
  part: string;
  /** Core's sentence pair: what is wrong, how to fix it. */
  message: string;
  /** The code's entry on the site's diagnostics page. */
  docs: string;
}

/** A run's result, for the document revision it was worked out from. */
export interface Diagnosed {
  revision: string;
  diagnostics: readonly Diagnostic[];
  /** Overlays (and other parts that open) that are closed now, so not checked. */
  closed: readonly string[];
}

/** What `diagnose` reads of a problem. */
export type Problem = Pick<InspectProblem, "code" | "message" | "root" | "component" | "part">;

/** The node ids of `doc` in the order the layer tree lists them: depth first, the root first. */
export function treeOrder(doc: Document): string[] {
  const order: string[] = [];
  const visit = (id: string) => {
    const node = nodeOf(doc, id);
    if (!node || order.includes(id)) return;
    order.push(id);
    for (const child of childrenOf(node)) visit(child);
  };
  visit(doc.root);
  return order;
}

/** The site page that explains `code`, in `locale`. */
export function docsOf(code: string, locale: Language): string {
  const path = isInspectCode(code)
    ? diagnosticDocsPath(code)
    : `/docs/diagnostics#${code.toLowerCase()}`;
  return localizePath(path, locale);
}

/**
 * Core's problems as the design's: each given to the node its instance's root is drawn in (the
 * nearest `[data-genui-node]` around it, inside `design`), one entry per node, code and part, in the
 * layer tree's order and then by code. A problem no node of the design holds — the workbench's own,
 * or a node `doc` does not have — is left out.
 */
export function diagnose(
  problems: readonly Problem[],
  design: Element,
  doc: Document,
  locale: Language,
): Diagnostic[] {
  const order = treeOrder(doc);
  const rank = new Map(order.map((id, index) => [id, index]));
  const seen = new Set<string>();
  const found: Diagnostic[] = [];
  for (const problem of problems) {
    const holder = problem.root.closest("[data-genui-node]");
    if (!holder || !design.contains(holder)) continue;
    const nodeId = holder.getAttribute("data-genui-node") ?? "";
    if (!rank.has(nodeId)) continue;
    const key = `${nodeId}\u0000${problem.code}\u0000${problem.component}\u0000${problem.part}`;
    if (seen.has(key)) continue;
    seen.add(key);
    found.push({
      nodeId,
      code: problem.code,
      component: problem.component,
      part: problem.part,
      message: problem.message,
      docs: docsOf(problem.code, locale),
    });
  }
  return found.sort(
    (a, b) =>
      (rank.get(a.nodeId) ?? 0) - (rank.get(b.nodeId) ?? 0) ||
      (a.code < b.code ? -1 : a.code > b.code ? 1 : 0) ||
      (a.part < b.part ? -1 : a.part > b.part ? 1 : 0),
  );
}

/**
 * There are two ways to read a result, and they are not the same:
 *
 * - `shownOf`, what the workbench shows: the last result there is, whatever revision it is of,
 *   until a newer one replaces it whole — the marks, counts and the list do not blink out while a
 *   change is checked again. Only a node the document no longer has loses its problems at once, so
 *   that nothing points at a node that is gone.
 * - `ofRevision`, what is handed on with a document (Copy for agent): the result of exactly that
 *   revision, or none. An older one never stands in for it.
 */

/** What the workbench shows of `result` for `doc`: all of it but what belongs to a node `doc` lacks. */
export function shownOf(result: Diagnosed | undefined, doc: Document): Diagnosed | undefined {
  if (!result) return undefined;
  const has = (id: string) => nodeOf(doc, id) !== undefined;
  const diagnostics = result.diagnostics.filter((each) => has(each.nodeId));
  const closed = result.closed.filter(has);
  // The same object when nothing is left out, so that what is worked out from it is kept.
  return diagnostics.length === result.diagnostics.length && closed.length === result.closed.length
    ? result
    : { ...result, diagnostics, closed };
}

/** `result` when it was worked out from `revision`; otherwise nothing. What goes with a document. */
export const ofRevision = (
  result: Diagnosed | undefined,
  revision: string,
): Diagnosed | undefined => (result?.revision === revision ? result : undefined);

/**
 * The nodes of `shown` (the document as the canvas draws it) whose state is a boolean `open` that
 * is not on: an overlay, a submenu, a disclosure — the engine's own test (`revealed` in model.ts).
 * What they hold is not drawn, so Core does not check it until the node is selected and opened.
 */
export function closedLayers(shown: Document): string[] {
  return treeOrder(shown).filter((id) => {
    const node = nodeOf(shown, id);
    if (!node) return false;
    const entry = catalog[node.component];
    const own = entry.fields.find((field) => field.key === entry.state);
    return own?.key === "open" && own.type.type === "boolean" && node.props?.open !== true;
  });
}

/** How many problems each node has: its own. */
export function countsOf(diagnostics: readonly Diagnostic[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const each of diagnostics) counts.set(each.nodeId, (counts.get(each.nodeId) ?? 0) + 1);
  return counts;
}

/** How many problems the nodes under `id` have, itself left out. */
export function inside(doc: Document, id: string, counts: ReadonlyMap<string, number>): number {
  const node = nodeOf(doc, id);
  if (!node) return 0;
  return childrenOf(node).reduce(
    (sum, child) => sum + (counts.get(child) ?? 0) + inside(doc, child, counts),
    0,
  );
}

/** Codes whose fix is a name or a label the person writes. */
const NAMING: ReadonlySet<string> = new Set([
  CHECK_CODES.overlay,
  CHECK_CODES.name,
  CHECK_CODES.label,
]);

/**
 * The id of the properties panel's field that fixes `diagnostic` on `node`, if it has one: the
 * field the catalog writes as the element's `aria-label` (an input's `label`), else the node's text
 * (a button's). Only for a problem of the node's own component, and one a name or label fixes.
 */
export function fieldFor(node: DesignNode, diagnostic: Diagnostic): string | undefined {
  if (!NAMING.has(diagnostic.code)) return undefined;
  const entry = catalog[node.component];
  if (entry.family !== diagnostic.component && entry.owner !== diagnostic.component)
    return undefined;
  const named = Object.entries(entry.to).find(
    ([key, target]) =>
      "as" in target &&
      !("on" in target) &&
      (target.as === "aria-label" || target.as === "aria-labelledby") &&
      entry.fields.some((field) => field.key === key),
  );
  if (named) return `wc-field-${named[0]}`;
  if (editsText(node)) return "wc-content";
  return undefined;
}

/**
 * The diagnostics as an agent gets them with the design: the revision they belong to, and each with
 * the six fields the engine's `checkHandoff` reads. `null`: not checked.
 */
export function handoffValue(
  revision: string,
  diagnostics: readonly Diagnostic[] | null,
): DiagnosticsHandoff {
  return {
    revision,
    diagnostics:
      diagnostics?.map(({ code, nodeId, component, part, message, docs }) => ({
        code,
        nodeId,
        component,
        part,
        message,
        docs,
      })) ?? null,
  };
}

/** `handoffValue` as the one line of JSON that "Copy for agent" puts in its text. */
export function handoffOf(revision: string, diagnostics: readonly Diagnostic[] | null): string {
  return JSON.stringify(handoffValue(revision, diagnostics));
}
