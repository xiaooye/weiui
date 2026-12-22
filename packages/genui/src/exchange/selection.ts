import type { JsonValue } from "../format";
import { jsonEqual } from "../json";
import {
  type ExchangeIssue,
  type ExchangeProposal,
  type Projection,
  type ProjectionNode,
  proposeChanges,
  readProjection,
  readProposal,
  reject,
  reviewProposal,
} from "./projection";

export interface ExchangeDiff {
  node: string;
  path: string;
  before: JsonValue | undefined;
  after: JsonValue | undefined;
}

export interface SelectionIssue extends ExchangeIssue {
  field?: string;
  choices?: (string | number | boolean)[];
}

export type SelectionResult =
  | {
      ok: true;
      proposal: ExchangeProposal;
      projection: Projection;
      selected: number[];
      diff: ExchangeDiff[];
      issues: ExchangeIssue[];
    }
  | { ok: false; issues: SelectionIssue[] };

function valueAt(node: ProjectionNode | undefined, path: string) {
  if (path === "children") return node?.children;
  const [group, key] = path.split(".");
  const values = group === "props" ? node?.props : node?.layout;
  return key && values && Object.hasOwn(values, key) ? values[key] : undefined;
}

/**
 * Decode the complete proposal, then replay selected operations in their original order.
 * An omitted selection reviews all operations; an empty selection previews the original
 * projection. The result is detached and grants no authority to save.
 */
export function reviewSelection(
  base: Projection,
  input: unknown,
  selected?: readonly number[],
): SelectionResult {
  const checked = readProjection(base);
  if (!checked.ok) return checked;
  const parsed = readProposal(checked.projection, input);
  if (!parsed.ok) return parsed;
  const { changes } = parsed.proposal;
  const chosen = new Set(selected ?? changes.keys());
  if (
    selected &&
    (chosen.size !== selected.length ||
      [...chosen].some((i) => !Number.isInteger(i) || i < 0 || i >= changes.length))
  ) {
    return reject(
      "invalid-input",
      "selected",
      "Invalid selection.",
      "Use distinct zero-based change indices or omit selected to review all changes.",
    );
  }
  const indices = [...chosen].sort((a, b) => a - b);
  const proposal = proposeChanges(
    checked.projection,
    changes.filter((_, i) => chosen.has(i)),
  );
  const reviewed = reviewProposal(checked.projection, proposal);
  const before = new Map(checked.projection.nodes.map((node) => [node.id, node]));
  if (!reviewed.ok) {
    const issues = reviewed.issues.map((issue) => {
      const match = /^changes\[(\d+)\]/.exec(issue.path);
      if (!match) return issue;
      const index = Number(match[1]);
      const change = proposal.changes[index];
      if (!change) return issue;
      const node = change.op === "insert" ? change.node.id : change.node;
      const field = "path" in change ? change.path : "children";
      return {
        ...issue,
        path: issue.path.replace(match[0], `changes[${indices[index]}]`),
        node,
        field,
        choices: before.get(node)?.choices?.[field],
      };
    });
    return { ok: false, issues };
  }

  // Collapse repeated edits to one net difference per field, including child order.
  const after = new Map(reviewed.projection.nodes.map((node) => [node.id, node]));
  const touched = new Map<string, { node: string; path: string }>();
  for (const change of proposal.changes) {
    const { node, path } = "path" in change ? change : { node: change.parent, path: "children" };
    touched.set(`${node}.${path}`, { node, path });
  }
  const diff: ExchangeDiff[] = [];
  for (const { node, path } of touched.values()) {
    const from = valueAt(before.get(node), path);
    const to = valueAt(after.get(node), path);
    if (!jsonEqual(from, to)) {
      diff.push({ node, path, before: from, after: to });
    }
  }
  return { ...reviewed, proposal, selected: indices, diff };
}
