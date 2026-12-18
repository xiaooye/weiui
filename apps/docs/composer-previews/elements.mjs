import { elementParts } from "@weiui/composer-engine/catalog";
import "../src/generated/composer/elements";
import { listen, target } from "./bridge.mjs";

function create({ tag, attrs, text }) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    const attribute = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    if (typeof value === "boolean") element.toggleAttribute(attribute, value);
    else element.setAttribute(attribute, String(value));
  }
  if (text !== undefined) element.textContent = text;
  return element;
}

function view(node) {
  const plan = elementParts(node);
  const element = create(plan);
  element.append(...plan.parts.map(create), ...node.children.map(view));
  return element;
}

listen((plan) => target.replaceChildren(view(plan)));
