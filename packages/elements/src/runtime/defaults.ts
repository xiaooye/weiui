import { type ComponentDefaults, mergeComponentDefaults } from "@weiui/core";
import { stateOf, variants } from "./element.js";
import { variants as visual, WuiVisualElement } from "./visual.js";

const attribute = "data-wui-defaults";
const owners = new WeakMap<Element, object>();

// The optional binder owns the observer and parsing. Individual element
// imports have no provider dependency. A moved node is released only by its
// current owner, regardless of which root's observer runs first.
export function bindScopes(root: Element | ShadowRoot, tags: Readonly<Record<string, string>>) {
  const selector = Object.keys(tags).join(",");
  const active = new Map<Element, string>();
  function sync(host: Element, remove = false) {
    const previous = active.get(host);
    const chain: string[] = [];
    if (!remove && root.contains(host)) {
      for (let p = host.parentElement; p; p = p.parentElement) {
        const raw = p.getAttribute(attribute);
        if (raw) chain.push(raw);
        if (p === root) break;
      }
    }
    if (!chain.length) {
      active.delete(host);
      if (owners.get(host) !== active) return;
      owners.delete(host);
      variants.delete(host);
      visual.delete(host);
    } else {
      const key = JSON.stringify(chain);
      if (previous === key && owners.get(host) === active) return;
      let config: ComponentDefaults | undefined;
      for (const raw of chain.reverse()) {
        try {
          config = mergeComponentDefaults(config, JSON.parse(raw));
        } catch {
          /* An incomplete edit leaves the surrounding defaults in effect. */
        }
      }
      active.set(host, key);
      owners.set(host, active);
      variants.set(host, config ?? {});
      visual.set(host, config?.[tags[host.localName] as keyof ComponentDefaults] ?? {});
    }
    if (host instanceof WuiVisualElement) host.attributeChangedCallback();
    else stateOf(host)?.u();
  }
  function scan(node: Node) {
    if (node instanceof Element && node.matches(selector) && node !== root) sync(node);
    if (node instanceof Element || node === root)
      for (const child of (node as ParentNode).querySelectorAll(selector)) sync(child);
  }
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes") scan(record.target);
      else
        for (const child of [...record.addedNodes, ...record.removedNodes])
          if (child.nodeType === 1) scan(child);
    }
  });
  observer.observe(root, { subtree: true, childList: true, attributeFilter: [attribute] });
  scan(root);
  return () => {
    observer.disconnect();
    for (const host of active.keys()) sync(host, true);
  };
}
