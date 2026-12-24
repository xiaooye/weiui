import {
  type ExchangeChange,
  type ExchangeProposal,
  type JsonValue,
  type Projection,
  type ProjectionNode,
  proposeChanges,
  reviewProposal,
  reviewSelection,
} from "@weiui/genui/exchange";
import type { ComposerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";

export const FILE_LIMIT = 1_000_000;
export const TARGETS = {
  react: "React",
  vue: "Vue",
  svelte: "Svelte",
  elements: "Elements",
} as const;

type Words = ComposerMessages["exchange"];

export interface Revision {
  projection: Projection;
  changes: ExchangeChange[];
}

export interface Session {
  base: Projection;
  past: Revision[];
  current: Revision;
  future: Revision[];
}

export function startSession(projection: Projection): Session {
  return { base: projection, current: { projection, changes: [] }, past: [], future: [] };
}

export function accept(session: Session, revision: Revision): Session {
  return {
    ...session,
    current: revision,
    past: [...session.past, session.current],
    future: [],
  };
}

export function undo(session: Session): Session {
  const last = session.past.at(-1);
  if (!last) return session;
  return {
    ...session,
    past: session.past.slice(0, -1),
    current: last,
    future: [session.current, ...session.future],
  };
}

export function redo(session: Session): Session {
  const next = session.future[0];
  if (!next) return session;
  return {
    ...session,
    past: [...session.past, session.current],
    current: next,
    future: session.future.slice(1),
  };
}

export function selectedProposal(
  session: Session,
  proposal: ExchangeProposal,
  indexes: readonly number[],
) {
  const chosen = reviewSelection(session.current.projection, proposal, indexes);
  if (!chosen.ok) return chosen;
  // Check the subset as part of the entire chain that the host will receive.
  const changes = [...session.current.changes, ...chosen.proposal.changes];
  const result = reviewProposal(session.base, proposeChanges(session.base, changes));
  return result.ok
    ? { ...result, diff: chosen.diff, revision: { projection: result.projection, changes } }
    : result;
}

// Only accept the structured edit_design result. Text, tool annotations and the
// supplied diff are never instructions. The v1 reader still checks the proposal.
export function unpackProposal(input: unknown) {
  const plain = (data: unknown): data is Record<string, unknown> =>
    typeof data === "object" && data !== null && !Array.isArray(data);
  if (plain(input) && !("format" in input) && !input.isError) {
    const result = "structuredContent" in input ? input.structuredContent : input;
    if (
      plain(result) &&
      result.ok === true &&
      "proposal" in result &&
      Array.isArray(result.selected) &&
      Array.isArray(result.diff)
    ) {
      return { input: result.proposal, mcp: true };
    }
  }
  return { input, mcp: false };
}

export function parentOf(projection: Projection, id: string) {
  return projection.nodes.find((node) => node.children?.includes(id));
}

export function nodeOf(projection: Projection, id: string) {
  return projection.nodes.find((node) => node.id === id);
}

/** Same-parent, ID-anchored movement; the exchanged contract validates the slot and subtree. */
export function move(
  projection: Projection,
  id: string,
  direction: -1 | 1,
): ExchangeChange | undefined {
  const parent = parentOf(projection, id);
  const node = nodeOf(projection, id);
  if (!parent || parent.locked || !parent.editable.includes("children")) return undefined;
  if (!node || node.slot || node.component === "ProtectedView") return undefined;
  const children = parent.children ?? [];
  const index = children.indexOf(id);
  if (index === -1 || index + direction < 0 || index + direction >= children.length)
    return undefined;
  const before = children[direction === -1 ? index - 1 : index + 2];
  return { op: "move", node: id, parent: parent.id, ...(before ? { before } : {}) };
}

export function describeChange(change: ExchangeChange, t: Words) {
  const placement = (before: string | undefined) =>
    before ? format(t.before, { node: before }) : t.end;
  switch (change.op) {
    case "move":
      return [
        format(t.move, { node: change.node, parent: change.parent }),
        placement(change.before),
      ].join(" · ");
    case "set":
      return format(t.setChange, { node: change.node, path: change.path });
    case "unset":
      return format(t.unsetChange, { node: change.node, path: change.path });
    case "insert":
      return [
        format(t.insertChange, {
          node: change.node.id,
          component: change.node.component,
          parent: change.parent,
        }),
        placement(change.before),
      ].join(" · ");
    case "remove":
      return format(t.removeChange, { node: change.node, parent: change.parent });
  }
}

export function valueText(value: JsonValue | undefined, t: Words): string {
  return value === undefined ? t.missing : JSON.stringify(value);
}

export function fieldValue(node: ProjectionNode | undefined, path: string) {
  const [group, key] = path.split(".");
  if (key === undefined) return undefined;
  const record = group === "layout" ? node?.layout : node?.props;
  return record && Object.hasOwn(record, key) ? record[key] : undefined;
}

/** Read a changed field's value, or the participating parent's ordered children. */
export function changedValue(
  projection: Projection,
  change: ExchangeChange,
): JsonValue | undefined {
  if (change.op === "set" || change.op === "unset")
    return fieldValue(nodeOf(projection, change.node), change.path);
  const parent = nodeOf(projection, change.parent);
  return parent?.children;
}

/** JSON text as a download; the caller passes only validated projections and constructed proposals. */
export function downloadJson(
  data:
    | Projection
    | ExchangeProposal
    | {
        format: "weiui-sample-motion";
        version: 1;
        scope: string;
        preferences: Record<string, JsonValue>;
      },
  filename: string,
) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function caption(node: ProjectionNode): string | undefined {
  for (const key of ["label", "title", "text"]) {
    const value = node.props?.[key];
    if (typeof value === "string") return value;
  }
  return undefined;
}
