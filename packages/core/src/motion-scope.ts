export function motionAncestors(node: Element | null | undefined): Element[] {
  const result: Element[] = [];
  while (node) {
    result.push(node);
    const root = node.getRootNode?.();
    node =
      node.assignedSlot ??
      node.parentElement ??
      (root && "host" in root ? (root as ShadowRoot).host : null);
  }
  return result;
}

/** Native media queries already cover the system preference. Relay just the portal's logical scope. */
export function relayMotionScope(source: Element, content: Element, backdrop?: Element | null) {
  const path = motionAncestors(source);
  const attribute = "data-wui-motion";
  const nodes = [content, ...(backdrop ? [backdrop] : [])]
    .filter((node) => !path.includes(node))
    .map((node) => {
      const initial = node.getAttribute(attribute);
      return {
        node,
        local: initial,
        owned: initial,
        writes: [] as [string | null, string | null][],
      };
    });
  const Observer = source.ownerDocument.defaultView?.MutationObserver;
  function rememberLocal(records: MutationRecord[]) {
    for (const state of nodes) {
      const changes = records.filter((record) => record.target === state.node);
      for (const [index, change] of changes.entries()) {
        const next =
          index + 1 < changes.length
            ? (changes[index + 1]?.oldValue ?? null)
            : state.node.getAttribute(attribute);
        const written = state.writes[0];
        if (written && written[0] === change.oldValue && written[1] === next) state.writes.shift();
        else state.local = next;
      }
    }
  }
  function apply(mode: string | null) {
    for (const state of nodes) {
      const { node, owned } = state;
      const actual = node.getAttribute(attribute);
      if (actual !== owned) state.local = actual;
      const local = state.local;
      const value = local === "none" || local === "off" ? local : (mode ?? local);
      state.owned = value;
      if (actual === value) continue;
      if (Observer) state.writes.push([actual, value]);
      if (value === null) node.removeAttribute(attribute);
      else node.setAttribute(attribute, value);
    }
  }
  const update = () => {
    let reduced = false;
    for (const ancestor of path) {
      const value = ancestor.getAttribute(attribute);
      if (value === "off" || value === "none") return apply("none");
      if (value === "reduced") reduced = true;
    }
    apply(reduced ? "reduced" : null);
  };
  const observer = Observer
    ? new Observer((records) => {
        rememberLocal(records);
        update();
      })
    : undefined;
  for (const node of [...path, ...nodes.map((state) => state.node)])
    observer?.observe(node, {
      attributes: true,
      attributeOldValue: true,
      attributeFilter: [attribute],
    });
  update();
  return {
    stop: () => {
      if (observer) {
        rememberLocal(observer.takeRecords());
        observer.disconnect();
      }
    },
    restore: () => apply(null),
  };
}
