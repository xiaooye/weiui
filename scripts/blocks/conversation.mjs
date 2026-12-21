import {
  renderPlan,
  templateDocument,
  templateTitle,
} from "../../packages/composer-engine/dist/index.js";

export function conversation(locale) {
  const tree = renderPlan(templateDocument("conversation", locale));
  const title = templateTitle("conversation", locale);
  const zh = locale === "zh";
  const list = tree.children.find((node) => node.family === "MessageList");
  const prompt = tree.children.find((node) => node.family === "PromptInput");
  for (const message of list.children) {
    const user = message.props.role === "user";
    message.props.authorName = user ? (zh ? "你" : "You") : zh ? "助手" : "Assistant";
    for (const node of message.children) {
      if (node.family === "Citations") {
        // A titled local source keeps this example usable offline.
        for (const source of node.props.sources) {
          delete source.url;
          source.kind = "file";
        }
      }
      if (node.family === "ToolCall") {
        node.props.input = node.props.inputSummary;
        node.props.output = zh
          ? "团队版，最多 10 人，可共享项目。"
          : "Team, up to 10 people, shared projects.";
      }
    }
    message.children = [
      { family: "Message", part: "author", export: "MessageAuthor", props: {}, children: [] },
      {
        family: "Message",
        part: "body",
        export: "MessageBody",
        props: {},
        children: message.children,
      },
    ];
  }
  const [textarea, toolbar] = prompt.children;
  const send = zh ? "发送消息" : "Send message";
  prompt.props["aria-label"] = send;
  toolbar.children[0].props["aria-label"] = send;
  // The Elements printer omits boolean false, but the textarea defaults to a built-in hint.
  textarea.props.hint = false;
  textarea.props["data-hint"] = "false";
  textarea.props.placeholder = zh ? "输入消息…" : "Write a message…";
  prompt.children.splice(1, 0, {
    family: "PromptInput",
    part: "hint",
    export: "PromptInputHint",
    props: {},
    children: [
      zh
        ? "Enter 发送，Shift+Enter 换行，Esc 停止回复。"
        : "Enter to send, Shift+Enter for a new line, Escape to stop.",
    ],
  });
  tree.children.unshift({
    family: "Heading",
    export: "Heading",
    props: { level: 1 },
    children: [title],
  });
  return { tree, title, form: false, behavior: "conversation.js", ai: true };
}
