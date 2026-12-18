import { createElement, Fragment } from "react";
import { createRoot } from "react-dom/client";
import { parts } from "../src/generated/composer/react";
import { listen, native, target } from "./bridge.mjs";

// Named slots are props: one child as it is, several in a fragment.
function slot(list) {
  return list.length === 1 ? view(list[0], 0) : createElement(Fragment, null, ...list.map(view));
}

function view(node, key) {
  if (typeof node === "string") return node;
  const props = { key };
  for (const [name, value] of Object.entries(node.props)) props[name] = native(value);
  for (const [name, list] of Object.entries(node.slots ?? {})) props[name] = slot(list);
  // A part whose one child takes its element (an overlay's trigger and its Button).
  if (node.merge === "asChild") props.asChild = true;
  return createElement(parts[node.export], props, ...node.children.map(view));
}

const root = createRoot(target);
let revision = 0;
listen(parts, (plan) => root.render(createElement("div", { key: ++revision }, view(plan, 0))));
