import { AI_STRINGS, type AiStrings } from "@weiui/core/ai";
import { stateOf } from "./element.js";

const scopes = new WeakMap<Element, AiStrings>();

export function aiStringsFor(element: Element): AiStrings {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const table = scopes.get(node);
    if (table) return table;
  }
  return AI_STRINGS;
}

/** Supply the AI text in one light DOM subtree. A later binding replaces this one. */
export function connectAiStrings(root: Element, strings: Partial<AiStrings>): () => void {
  const table: AiStrings = { ...AI_STRINGS, ...strings };
  function refresh() {
    stateOf(root)?.u();
    for (const el of root.querySelectorAll("*")) stateOf(el)?.u();
  }
  scopes.set(root, table);
  refresh();
  return () => {
    if (scopes.get(root) !== table) return;
    scopes.delete(root);
    refresh();
  };
}
