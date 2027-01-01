import { memo, type ReactNode } from "react";

interface SlotContentProps<Scope> {
  /** What the consumer gave: a function of the entry's scope, or the same for every entry. */
  readonly render: ReactNode | ((scope: Scope) => ReactNode);
  readonly scope: Scope;
}

function Content<Scope extends object>({ render, scope }: SlotContentProps<Scope>): ReactNode {
  return typeof render === "function" ? render(scope) : render;
}

/**
 * The consumer's content of one entry of a list, a component of its own (a blueprint's default slot
 * in an `each`): it renders again for another function or another scope, and not because the list
 * around it does.
 */
export const SlotContent = /* @__PURE__ */ memo(Content, (before, after) => {
  const scope = after.scope as Record<string, unknown>;
  return (
    before.render === after.render &&
    Object.entries(before.scope).every(([name, value]) => Object.is(value, scope[name]))
  );
}) as typeof Content;
