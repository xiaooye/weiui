import { catalog, isComponent } from "@weiui/composer-engine/catalog";

export const target = document.getElementById("preview");
const text = (value) => typeof value === "string" && value.length <= 10000;
const record = (value) =>
  value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;

// Validate the message against the same generated fields as the property inspector.
function validPlan(plan) {
  let remaining = 500;
  function visit(node, depth) {
    if (--remaining < 0 || depth > 24 || !record(node) || !text(node.id)) return false;
    const { component, props, children, checked } = node;
    if (!text(component) || !isComponent(component) || !record(props)) return false;
    const entry = catalog[component];
    for (const [key, value] of Object.entries(props)) {
      if (entry.defaults && Object.hasOwn(entry.defaults, key) && entry.defaults[key] === value)
        continue;
      const field = entry.fields.find((item) => item.key === key);
      if (!field || key === entry.state) return false;
      if (field.enum) {
        if (!field.enum.includes(value)) return false;
      } else if (field.type === "integer") {
        if (!Number.isInteger(value) || value < field.minimum || value > field.maximum)
          return false;
      } else if (field.type === "string" ? !text(value) : typeof value !== field.type) return false;
    }
    if (entry.state === "checked" ? typeof checked !== "boolean" : checked !== undefined)
      return false;
    if (node.text !== undefined && (entry.children !== "text" || !text(node.text))) return false;
    if (!Array.isArray(children) || (entry.children !== "nodes" && children.length)) return false;
    return children.every(
      (child) => visit(child, depth + 1) && entry.accepts.includes(child.component),
    );
  }
  return visit(plan, 0);
}

export function listen(render) {
  window.addEventListener("message", ({ source, origin, data }) => {
    if (source !== window.parent || source === window || origin !== location.origin) return;
    if (record(data) && data.type === "weiui:composer-plan" && validPlan(data.plan)) {
      document.documentElement.lang = data.lang === "zh" ? "zh" : "en";
      render(data.plan);
    }
  });
}
