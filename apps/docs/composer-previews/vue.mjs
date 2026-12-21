import { cssText } from "@weiui/composer-engine/catalog";
import { h, render } from "vue";
import { parts } from "../src/generated/composer/vue";
import { listen, native, target } from "./bridge.mjs";

function view(node) {
  if (typeof node === "string") return node;
  const props = {};
  for (const [name, value] of Object.entries(node.props)) props[name] = native(value);
  // The node's layout: on its component, or on a div around one that has no box to take it.
  const style = node.style === undefined ? undefined : cssText(node.style);
  if (style !== undefined && !node.wrapper) props.style = style;
  // A part whose one child takes its element (an overlay's trigger and its Button).
  if (node.merge === "asChild") props.asChild = true;
  const slots = {};
  if (node.children.length) slots.default = () => node.children.map(view);
  for (const [name, list] of Object.entries(node.slots ?? {})) slots[name] = () => list.map(view);
  const drawn = h(parts[node.export], props, slots);
  return style !== undefined && node.wrapper ? h("div", { style }, [drawn]) : drawn;
}

listen(parts, (plan) => {
  render(null, target);
  render(view(plan), target);
});
