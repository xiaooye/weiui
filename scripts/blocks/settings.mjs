import { renderPlan, templateDocument } from "../../packages/composer-engine/dist/index.js";

const integration = {
  en: {
    host: "Connect storage in main.js. Without submit, Save only updates this session.",
    callbacks: {
      "submit(data, signal)":
        "Persist the FormData snapshot. Resolve after saving or reject to keep edits and show a retryable error.",
      "onDirtyChange(dirty)":
        "Decide when to warn before closing or navigating. The host controls forced locks and draft retention.",
    },
    behavior:
      "Save and Cancel are disabled during submission. Later edits stay dirty. Cancel restores the last saved values without closing the host.",
    cleanup:
      "Call the disposer returned by connect on unmount. Honor the abort signal in submit. Aborting does not undo a committed write.",
  },
  zh: {
    host: "在 main.js 接入存储。未提供 submit 时，保存仅更新当前会话。",
    callbacks: {
      "submit(data, signal)":
        "持久化提交时的 FormData 快照。写入成功后再完成，失败时拒绝请求，让页面保留编辑并提示重试。",
      "onDirtyChange(dirty)": "决定关闭或切页时是否提醒。强制锁定和草稿保留由宿主决定。",
    },
    behavior:
      "提交时禁用保存和取消，期间的新编辑仍标记为未保存。取消会恢复最近保存的值，宿主保持打开。",
    cleanup:
      "卸载时调用 connect 返回的清理函数。让 submit 响应中止信号，已提交的写入不会自动撤销。",
  },
};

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
    if (node.family === "Stack" && node.children.some((child) => child.id === "save"))
      node.props.wrap = "wrap";
    if (node.family === "Button") node.props.type = node.id === "save" ? "submit" : "reset";
    node.children.forEach(prepare);
  }
  prepare(tree);
  return {
    tree,
    title: locale === "zh" ? "设置" : "Settings",
    form: true,
    behavior: "settings.js",
    integration: integration[locale],
  };
}
