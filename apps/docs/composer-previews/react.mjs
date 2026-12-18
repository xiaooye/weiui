import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { parts as components } from "../src/generated/composer/react";
import { listen, target } from "./bridge.mjs";

function view(node) {
  const props = { ...node.props, key: node.id };
  if (node.checked !== undefined) {
    return createElement(components[node.component], { ...props, defaultChecked: node.checked });
  }
  return createElement(components[node.component], props, node.text ?? node.children.map(view));
}

const root = createRoot(target);
let revision = 0;
listen((plan) => root.render(createElement("div", { key: ++revision }, view(plan))));
