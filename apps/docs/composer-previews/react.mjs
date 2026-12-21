import { reactStyle } from "@weiui/composer-engine/catalog";
import { createElement, Fragment } from "react";
import { createRoot } from "react-dom/client";
import { later, parts } from "../src/generated/composer/react";
import { listen, native, target } from "./bridge.mjs";

// Named slots are props: one child as it is, several in a fragment.
function slot(list) {
  return list.length === 1 ? view(list[0], 0) : createElement(Fragment, null, ...list.map(view));
}

function view(node, key) {
  if (typeof node === "string") return node;
  // The node's layout: on its component, or on a div around one that has no box to take it.
  const style = node.style === undefined ? undefined : reactStyle(node.style);
  const around = style !== undefined && node.wrapper === true;
  const props = around ? {} : { key, ...(style ? { style } : {}) };
  for (const [name, value] of Object.entries(node.props)) props[name] = native(value);
  for (const [name, list] of Object.entries(node.slots ?? {})) props[name] = slot(list);
  // A part whose one child takes its element (an overlay's trigger and its Button).
  if (node.merge === "asChild") props.asChild = true;
  const drawn = createElement(parts[node.export], props, ...node.children.map(view));
  return around ? createElement("div", { key, style }, drawn) : drawn;
}

/** Every export a plan names. */
function exportsOf(node, out = new Set()) {
  if (typeof node === "string") return out;
  out.add(node.export);
  for (const list of Object.values(node.slots ?? {})) for (const each of list) exportsOf(each, out);
  for (const each of node.children) exportsOf(each, out);
  return out;
}

const root = createRoot(target);
const bindings = { ...parts, ...later };
let revision = 0;
listen(bindings, async (plan) => {
  const mine = ++revision;
  // An isolated integration (a chart, a table, an editor) loads the first time a plan uses it.
  for (const name of exportsOf(plan)) {
    if (!Object.hasOwn(parts, name) && Object.hasOwn(later, name))
      parts[name] = (await later[name]())[name];
  }
  if (mine === revision) root.render(createElement("div", { key: mine }, view(plan, 0)));
});
