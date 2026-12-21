import { partExport } from "../../packages/composer-engine/dist/bindings.js";

const component = (family, props, ...children) => ({ family, export: family, props, children });
const content = (...children) => ({
  family: "Card",
  part: "content",
  export: partExport("Card", "content"),
  props: {},
  children,
});

export function dashboard(locale) {
  const zh = locale === "zh";
  const title = zh ? "项目概览" : "Project overview";
  const actions = [zh ? "本周" : "This week", zh ? "上周" : "Last week"];
  const tree = component(
    "Stack",
    { gap: 4 },
    component("Heading", { level: 1 }, title),
    component(
      "Card",
      { variant: "outlined" },
      content(
        component(
          "Stack",
          { gap: 3 },
          component("Heading", { level: 2 }, zh ? "项目进展" : "Project activity"),
          component(
            "Stack",
            { direction: "row", wrap: "wrap", gap: 2 },
            ...actions.map((label) =>
              component("Button", { type: "button", variant: "outline" }, label),
            ),
          ),
        ),
      ),
    ),
  );
  return { title, tree, behavior: "dashboard.js" };
}
