import { partExport } from "../../packages/composer-engine/dist/bindings.js";

const component = (family, props, ...children) => ({ family, export: family, props, children });
const content = (...children) => ({
  family: "Card",
  part: "content",
  export: partExport("Card", "content"),
  props: {},
  children,
});

const integration = {
  en: {
    host: "Connect a data source in main.js. Without load, the overview uses sample counts and offers a state preview.",
    callbacks: {
      "load(period, signal)":
        "Use week or previous. Return rows with a text label and a non-negative safe integer count, an empty array for no data, or reject on failure.",
    },
    behavior:
      "Switching periods replaces the active request. Late results are ignored. Retry reloads the chosen period and returns focus to its button.",
    cleanup:
      "Call the disposer returned by connect on unmount. Honor the abort signal in load to stop outstanding work.",
  },
  zh: {
    host: "在 main.js 接入数据源。未提供 load 时，概览使用示例数据并提供状态预览。",
    callbacks: {
      "load(period, signal)":
        "时段为 week 或 previous。返回包含文本 label 和非负安全整数 count 的记录数组。空数据返回空数组，失败时拒绝请求。",
    },
    behavior: "切换时段会中止上次请求并忽略迟到的结果。重试重新加载所选时段，焦点回到对应按钮。",
    cleanup: "卸载时调用 connect 返回的清理函数。让 load 响应中止信号，停止尚未完成的工作。",
  },
};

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
  return { title, tree, behavior: "dashboard.js", integration: integration[locale] };
}
