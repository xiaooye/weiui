import { renderPlan, templateDocument } from "../../packages/composer-engine/dist/index.js";

export function settings(locale) {
  const tree = renderPlan(templateDocument("settings", locale));
  function prepare(node) {
    if (typeof node === "string") return;
    if (node.export === "CardContent") {
      const grid = node.children[0];
      grid.family = grid.export = "Grid";
      grid.props = { "data-layout": "settings" };
    }
    if (node.family === "Input") {
      delete node.props["aria-label"];
      node.props.required = true;
    }
    if (node.export === "Field") {
      const [label, control] = node.children;
      if (control.family === "Select") {
        // For two choices, native radios retain normal form semantics and can
        // restore the last saved preference without opening a selection popup.
        const content = control.children.find((part) => part.export === "SelectContent");
        const name = label.children.join("");
        label.family = label.export = "Text";
        delete label.part;
        label.props = { size: "sm", weight: "medium" };
        control.family = control.export = "RadioGroup";
        control.props = { ...control.props, "aria-label": name, orientation: "vertical" };
        control.children = content.children.map((item) => ({
          ...item,
          family: "RadioGroup",
          export: "RadioGroupItem",
          part: "item",
        }));
      }
    }
    if (node.family === "Button") node.props.type = node.id === "save" ? "submit" : "reset";
    node.children.forEach(prepare);
  }
  prepare(tree);
  return {
    tree,
    title: locale === "zh" ? "设置" : "Settings",
    form: true,
    behavior: "settings.js",
  };
}
