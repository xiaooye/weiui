import { h, render } from "vue";
import { parts } from "../src/generated/composer/vue";
import { listen, native, target } from "./bridge.mjs";

function view(node) {
  if (typeof node === "string") return node;
  const props = {};
  for (const [name, value] of Object.entries(node.props)) props[name] = native(value);
  // A part whose one child takes its element (an overlay's trigger and its Button).
  if (node.merge === "asChild") props.asChild = true;
  const slots = {};
  if (node.children.length) slots.default = () => node.children.map(view);
  for (const [name, list] of Object.entries(node.slots ?? {})) slots[name] = () => list.map(view);
  return h(parts[node.export], props, slots);
}

listen(parts, (plan) => {
  render(null, target);
  render(view(plan), target);
});
