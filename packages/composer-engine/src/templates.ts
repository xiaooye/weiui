import type { GenLayout } from "@weiui/genui/layout";
import type { Component, Value } from "./catalog.js";
import { createDocument, type Document, DocumentError, type Language } from "./document.js";
import { type Command, edit, openEditor, refuse } from "./editor.js";

/*
 * Designs to start from. Each is a list of the editor's own insert commands over catalog names,
 * applied to a blank design: a template the catalog no longer allows fails to build, and the
 * tests build every one in both languages.
 */

type Words = { readonly en: string; readonly zh: string };
interface Spec {
  readonly component: Component;
  readonly id?: string;
  readonly props?: Readonly<Record<string, Value | Words>>;
  readonly text?: Words;
  readonly children?: readonly Spec[];
  /** Written with the editor's layout command, once the node is placed. */
  readonly layout?: GenLayout;
}
interface Template {
  readonly title: Words;
  readonly description: Words;
  readonly nodes: readonly Spec[];
}

const w = (en: string, zh: string): Words => ({ en, zh });
const field = (id: string, label: Words, input: Spec): Spec => ({
  component: "Field",
  children: [
    { component: "Field.label", text: label },
    { ...input, id },
  ],
});
const card = (title: Words, children: readonly Spec[], footer?: readonly Spec[]): Spec => ({
  component: "Card",
  props: { variant: "outlined" },
  children: [
    {
      component: "Card.header",
      children: [{ component: "Heading", props: { level: 2 }, text: title }],
    },
    { component: "Card.content", children: [{ component: "Stack", props: { gap: 4 }, children }] },
    ...(footer ? [{ component: "Card.footer" as const, children: footer }] : []),
  ],
});

/** As wide as its column up to 400px, centred in it: a form standing alone. */
const narrow = (spec: Spec): Spec => ({
  component: "Container",
  props: { maxWidth: "400px", padding: "none" },
  children: [spec],
});

const TEMPLATES = {
  login: {
    title: w("Sign in", "登录"),
    description: w("An email and password form in a card.", "卡片里的邮箱和密码表单。"),
    nodes: [
      narrow(
        card(
          w("Sign in", "登录"),
          [
            {
              component: "Text",
              props: { color: "muted" },
              text: w("Welcome back.", "欢迎回来。"),
            },
            field("email", w("Email", "邮箱"), {
              component: "Input",
              props: {
                type: "email",
                name: "email",
                required: true,
                placeholder: "you@example.com",
              },
            }),
            field("password", w("Password", "密码"), {
              component: "Input",
              props: { type: "password", name: "password", required: true, revealable: true },
            }),
            {
              component: "Checkbox",
              id: "remember",
              props: { name: "remember", label: w("Remember me", "记住我") },
            },
          ],
          [
            {
              component: "Stack",
              props: { gap: 2 },
              children: [
                {
                  component: "Button",
                  id: "submit",
                  props: { type: "submit", fullWidth: true },
                  text: w("Sign in", "登录"),
                },
                {
                  component: "Link",
                  props: { href: "https://example.com/reset-password" },
                  text: w("Forgot your password?", "忘记密码？"),
                },
              ],
            },
          ],
        ),
      ),
    ],
  },
  settings: {
    title: w("Settings", "设置"),
    description: w("A profile and notification settings page.", "个人资料与通知的设置页。"),
    nodes: [
      { component: "Heading", props: { level: 1 }, text: w("Settings", "设置") },
      {
        component: "Text",
        props: { color: "muted" },
        text: w("Manage your profile and how we reach you.", "管理个人资料和通知方式。"),
      },
      card(w("Profile", "个人资料"), [
        field("display-name", w("Display name", "显示名称"), {
          component: "Input",
          props: { name: "displayName", value: w("Ada Lovelace", "林晓") },
        }),
        field("language", w("Language", "语言"), {
          component: "Select",
          props: { name: "language", value: "en" },
          children: [
            { component: "Select.item", props: { value: "en" }, text: w("English", "英语") },
            { component: "Select.item", props: { value: "zh" }, text: w("Chinese", "中文") },
          ],
        }),
      ]),
      card(w("Notifications", "通知"), [
        {
          component: "Switch",
          id: "email-updates",
          props: { name: "emailUpdates", checked: true, label: w("Email updates", "邮件通知") },
        },
        {
          component: "Switch",
          id: "product-news",
          props: { name: "productNews", label: w("Product news", "产品动态") },
        },
      ]),
      {
        component: "Stack",
        props: { direction: "row", gap: 2 },
        children: [
          { component: "Button", id: "save", text: w("Save changes", "保存更改") },
          { component: "Button", props: { variant: "outline" }, text: w("Cancel", "取消") },
        ],
      },
    ],
  },
  conversation: {
    title: w("Conversation", "对话"),
    description: w(
      "An assistant's reply with a tool call and its sources, suggested prompts and a prompt box.",
      "助手的回答，带一次工具调用和来源，还有建议问题和输入框。",
    ),
    nodes: [
      {
        component: "MessageList",
        props: { label: w("Conversation", "对话") },
        children: [
          {
            component: "Message",
            id: "question",
            props: { role: "user" },
            children: [
              {
                component: "Text",
                text: w("Which plan fits a team of five?", "五个人的团队用哪个方案合适？"),
              },
            ],
          },
          {
            component: "Message",
            id: "answer",
            props: { role: "assistant" },
            children: [
              {
                component: "ToolCall",
                id: "search",
                props: {
                  name: "search_plans",
                  title: w("Searched the plans", "查询了方案"),
                  status: "succeeded",
                  inputSummary: w("team of 5", "5 人团队"),
                },
              },
              {
                component: "StreamingText",
                props: {
                  markdown: true,
                  text: w(
                    "The **Team** plan fits: it covers up to ten people and includes shared projects [1].",
                    "**团队版**合适：最多十人使用，并且包含共享项目 [1]。",
                  ),
                },
              },
              {
                component: "Citations",
                children: [
                  {
                    component: "Citations.source",
                    props: {
                      sourceId: "1",
                      url: "https://example.com/pricing",
                      title: w("Pricing", "价格"),
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        component: "PromptSuggestions",
        id: "suggestions",
        props: { label: w("Suggestions", "建议") },
        children: [
          {
            component: "PromptSuggestions.item",
            props: { value: "compare", label: w("Compare it with Pro", "和专业版比较") },
          },
          {
            component: "PromptSuggestions.item",
            props: { value: "trial", label: w("Start a free trial", "开始免费试用") },
          },
        ],
      },
      { component: "PromptInput", id: "prompt", props: { label: w("Message", "消息") } },
    ],
  },
} as const satisfies Record<string, Template>;

export type TemplateName = keyof typeof TEMPLATES;
export const templateNames = Object.keys(TEMPLATES) as TemplateName[];
export const isTemplate = (name: string): name is TemplateName => Object.hasOwn(TEMPLATES, name);

const isWords = (value: Value | Words): value is Words =>
  typeof value === "object" && !Array.isArray(value) && "en" in value;

/** The templates, each with its title and what it holds, in one language. */
export function templateList(locale: Language = "en") {
  return templateNames.map((name) => ({
    name,
    title: TEMPLATES[name].title[locale],
    description: TEMPLATES[name].description[locale],
  }));
}

/** The commands that build a template into a blank design whose root is `root`. */
export function templateCommands(name: TemplateName, locale: Language, root = "root"): Command[] {
  const commands: Command[] = [];
  let serial = 0;
  const add = (spec: Spec, parent: string, index: number) => {
    const id = spec.id ?? `n${++serial}`;
    const props = Object.fromEntries(
      Object.entries(spec.props ?? {}).map(([key, value]) => [
        key,
        isWords(value) ? value[locale] : value,
      ]),
    );
    commands.push({
      type: "insert",
      component: spec.component,
      at: { parent, index },
      id,
      locale,
      ...(Object.keys(props).length ? { props } : {}),
      ...(spec.text ? { text: spec.text[locale] } : {}),
    });
    if (spec.layout) commands.push({ type: "layout", id, layout: spec.layout });
    for (const [at, child] of (spec.children ?? []).entries()) add(child, id, at);
  };
  for (const [index, spec] of TEMPLATES[name].nodes.entries()) add(spec, root, index);
  return commands;
}

/** A template as a document in one language. Throws `DocumentError` if the catalog refuses it. */
export function templateDocument(name: TemplateName, locale: Language = "en"): Document {
  let editor = openEditor(createDocument(locale, "blank"));
  for (const [index, command] of templateCommands(name, locale).entries()) {
    const issue = refuse(editor.doc, command);
    if (issue) throw new DocumentError([{ ...issue, command: index }]);
    editor = edit(editor, command);
  }
  return editor.doc;
}

export const templateTitle = (name: TemplateName, locale: Language) =>
  TEMPLATES[name].title[locale];
