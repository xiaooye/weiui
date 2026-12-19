import { exportsIn, markupOf } from "@weiui/composer-engine/catalog";
import "../src/generated/composer/elements";
import { listen, target } from "./bridge.mjs";

// The plan's components by export name, as the other runtimes' bindings hold them: only those
// whose family Elements has.
const bindings = Object.fromEntries(
  Object.values(exportsIn("elements"))
    .flat()
    .map((name) => [name, true]),
);

listen(bindings, (plan) => {
  // The engine's printer escapes every text and attribute value it writes.
  const { html, properties } = markupOf(plan);
  target.innerHTML = html;
  for (const [id, values] of Object.entries(properties)) {
    const element = document.getElementById(id);
    if (element) for (const [name, value] of Object.entries(values)) element[name] = value;
  }
});
