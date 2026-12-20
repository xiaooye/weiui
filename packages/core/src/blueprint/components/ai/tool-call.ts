/*
 * One tool invocation: a group named by its trigger, whose name says the tool, its summary and its
 * status. Input and output are untrusted and always render as text; the approval (the consumer's
 * Confirmation) stays visible while the call is collapsed. Without content it renders its whole
 * anatomy: trigger, input and output, the approval slot. Each new status is told to Core, which
 * announces a failure once.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  defined,
  el,
  eq,
  fixed,
  get,
  not,
  omit,
  type PropSpec,
  prop,
  slot,
  slotted,
  text,
  use,
  when,
} from "../../format";

const headingLevel: Record<string, PropSpec> = {
  headingLevel: {
    type: { oneOf: [2, 3, 4, 5, 6] },
    default: 4,
    description: "The heading's level.",
  },
};

/** A section of the content, its heading and its value as text: rendered only when there is one. */
const section = (side: "input" | "output", description: string) => {
  const Side = side === "input" ? "Input" : "Output";
  return {
    description,
    tag: "section",
    part: side,
    when: defined(call(`get${Side}Text`)),
    props: headingLevel,
    children: [
      el("h{headingLevel}", {
        part: `${side}Label`,
        children: [text(call(`get${Side}Label`))],
      }),
      el("pre", {
        part: `${side}Value`,
        children: [text(get(call(`get${Side}Text`), "text"))],
      }),
    ],
  };
};

export const toolCall = blueprint({
  name: "ToolCall",
  controller: "ToolCall",
  entry: "ai",
  options: {
    name: asProp({ required: true }),
    title: asProp({ hostName: "tool-call-title" }),
    status: asProp({ required: true }),
    input: asProp(),
    inputSummary: asProp(),
    output: asProp(),
    error: asProp(),
    open: asModel(),
    maxChars: asProp(),
    formatValue: asProp(),
    closedContent: fixed("unmounted", "The content is rendered only while open."),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    ToolCall: {
      childrenDescription:
        "Custom tool-call composition replacing its default trigger and details.",
      tag: "div",
      part: "root",
      syncs: { syncStatus: prop("status") },
      children: [
        slot({
          fallback: [
            use("ToolCallTrigger"),
            use("ToolCallContent"),
            when(slotted("approval"), [
              use("ToolCallApproval", { children: [slot({ name: "approval" })] }),
            ]),
          ],
        }),
      ],
    },
    ToolCallTrigger: {
      childrenDescription: "Custom control content for expanding or collapsing the tool call.",
      description:
        "The disclosure button: its name says the tool, its summary and its status. Its content replaces them.",
      tag: "button",
      part: "trigger",
      children: [
        slot({
          fallback: [
            el("span", { part: "name", children: [text(call("getName"))] }),
            when(not(eq(call("getSummary"), "")), [
              " ",
              el("span", { part: "summary", children: [text(call("getSummary"))] }),
            ]),
            " ",
            use("ToolCallStatus"),
          ],
        }),
      ],
    },
    ToolCallStatus: {
      description: "The status in words, with an icon for the eye only.",
      tag: "span",
      part: "status",
      children: [el("span", { part: "statusIcon" }), text(call("getStatusText"))],
    },
    ToolCallContent: {
      childrenDescription: "Custom input and output details replacing the default sections.",
      description:
        'Input and output (its content replaces them), rendered only while open. After them, when either was shortened, a note and "Show all".',
      tag: "div",
      part: "content",
      when: call("isOpen"),
      children: [
        slot({ fallback: [use("ToolCallInput"), use("ToolCallOutput")] }),
        when(not(get(get(call("getShowAllProps"), "attributes"), "hidden")), [
          el("p", { part: "truncated", children: [text(call("getTruncatedText"))] }),
          el("button", { part: "showAll", children: [text(call("getShowAllLabel"))] }),
        ]),
      ],
    },
    ToolCallInput: section(
      "input",
      "The arguments, as text: never Markdown, never HTML. Nothing when there are none.",
    ),
    ToolCallOutput: section(
      "output",
      "The result, or the error, as text: never Markdown, never HTML. Nothing when there is none.",
    ),
    ToolCallApproval: {
      childrenDescription: "Approval controls for the tool call.",
      description:
        "Where the approval (the consumer's Confirmation) goes: outside the content, visible while the call awaits approval only.",
      tag: "div",
      part: "approval",
      when: call("needsApproval"),
    },
  },
});
