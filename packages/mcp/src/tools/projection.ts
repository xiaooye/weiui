import { rules } from "@weiui/composer-engine";
import { validateNode } from "@weiui/genui";
import {
  type ExchangeChange,
  type ExchangeIssue,
  type ProjectionNode,
  proposeChanges,
  readProjection,
  reviewSelection,
} from "@weiui/genui/exchange";

// Only the caller's public data crosses this boundary. The host alone has the
// master file, current grants, binding values, handlers and authority to save.
const note =
  "Preview only. The host rechecks permissions and revision before saving. If either changes, export a fresh projection and review again.";

function failure(path: string, message: string, hint: string) {
  return { ok: false, issues: [{ code: "invalid-input", path, message, hint }] };
}

export function invalidMode() {
  return failure(
    "projection",
    "Choose one set of design arguments.",
    "Read with projection alone. Propose with projection, changes and optional selected. Use commands only for ordinary designs.",
  );
}

function valueAt(node: ProjectionNode | undefined, path: string) {
  if (path === "children") return node?.children;
  const [group, key] = path.split(".");
  const values = group === "props" ? node?.props : node?.layout;
  return key && values && Object.hasOwn(values, key) ? values[key] : undefined;
}

function fieldRule(component: string, key: string) {
  const props = rules.components.get(component)?.props;
  if (!props || !Object.hasOwn(props, key)) return;
  return props[key];
}

/** A node's fields and its position have separate grants in exchange v1. */
export function inspectProjection(input: unknown) {
  const result = readProjection(input);
  if (!result.ok) return result;
  const { nodes, ...identity } = result.projection;
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const issues = result.issues.filter((issue) => issue.code !== "unverified-target");
  return {
    ok: true,
    ...identity,
    ...(issues.length && { issues }),
    nodes: nodes.map((node) => {
      const { id, component, children, slot, editable, choices } = node;
      const fields = editable.filter((path) => path.includes("."));
      return {
        id,
        component,
        children,
        slot,
        editable,
        ...(editable.includes("children") && {
          movableChildren: (children ?? []).filter((child) => {
            const item = byId.get(child);
            return item && !item.slot && item.component !== "ProtectedView";
          }),
        }),
        ...(fields.length && {
          fields: Object.fromEntries(
            fields.map((path) => {
              const def = path.startsWith("props.")
                ? fieldRule(component, path.slice(6))
                : undefined;
              return [
                path,
                {
                  value: valueAt(node, path),
                  ...(choices?.[path] ? { choices: choices[path] } : def && { type: def.type }),
                  ...(def?.required && { required: true }),
                },
              ];
            }),
          ),
        }),
      };
    }),
    note,
  };
}

// A projection can omit required fields, children and bindings, and its host may
// have a different catalog. Check only the explicit values whose types we know.
function invalidValue(component: string, id: string, key: string, value: unknown) {
  const def = fieldRule(component, key);
  if (!def || (def.type.type === "string" && def.type.format === "image")) return;
  const { errors } = validateNode({ component, id, props: { [key]: value } }, rules, "nodes", {
    streaming: true,
  });
  return errors.find((error) => error.severity === "error");
}

function checkFields(
  change: ExchangeChange,
  nodes: Map<string, ProjectionNode>,
): ExchangeIssue | undefined {
  if (change.op === "insert") {
    const { id, component, props } = change.node;
    nodes.set(id, { id, component, editable: [] });
    for (const [key, value] of Object.entries(props ?? {})) {
      const issue = invalidValue(component, id, key, value);
      if (issue) return { ...issue, node: id };
    }
  }
  if (change.op !== "set" || !change.path.startsWith("props.")) return;
  const node = nodes.get(change.node);
  if (!node || node.choices?.[change.path]) return;
  const issue = invalidValue(node.component, node.id, change.path.slice(6), change.value);
  if (issue) return { ...issue, node: node.id };
}

export function proposeFromProjection(input: unknown, changes?: unknown[], selected?: number[]) {
  const checked = readProjection(input);
  if (!checked.ok) return checked;
  const base = checked.projection;
  if (!changes?.length)
    return failure("changes", "No changes supplied.", "Pass at least one exchange operation.");
  const reviewed = reviewSelection(base, { ...proposeChanges(base, []), changes }, selected);
  if (!reviewed.ok) return reviewed;
  if (!reviewed.selected.length)
    return failure(
      "selected",
      "Invalid selection.",
      "Use distinct zero-based change indices or omit selected to review all changes.",
    );
  const { proposal, selected: indices, diff } = reviewed;
  const known = new Map(base.nodes.map((node) => [node.id, node]));
  for (const [i, change] of proposal.changes.entries()) {
    const issue = checkFields(change, known);
    if (issue) return { ok: false, issues: [{ ...issue, changeIndex: indices[i] }] };
  }
  return { ok: true, proposal, selected: indices, diff, note };
}
