import { h, render } from "vue";
import { parts as components } from "../src/generated/composer/vue";
import { listen, target } from "./bridge.mjs";

function view(node) {
  if (node.checked !== undefined) {
    return h(components[node.component], { ...node.props, defaultChecked: node.checked });
  }
  return h(components[node.component], node.props, () => node.text ?? node.children.map(view));
}

listen((plan) => {
  render(null, target);
  render(view(plan), target);
});
