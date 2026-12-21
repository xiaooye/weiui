import { act, render, screen } from "@testing-library/react";
import { configureDiagnostics, resetDiagnostics } from "@weiui/core";
import type { MessagePart, MessageRole } from "@weiui/core/ai";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AiProvider } from "../../shared/ai-provider";
import {
  CodeBlock,
  Message,
  MessageAuthor,
  MessageAvatar,
  MessageBody,
  MessageList,
  MessageTime,
  StreamingText,
} from "..";

// Message's `role` is the author's role (MessageRole), not an ARIA role.
const user: MessageRole = "user";
const assistant: MessageRole = "assistant";

/** The next animation frame, when a stream's text reaches the page. */
const frame = () =>
  act(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  });

afterEach(() => {
  configureDiagnostics({ silence: true });
  resetDiagnostics();
  vi.restoreAllMocks();
});

describe("StreamingText", () => {
  it("a delta renders only the open end: settled blocks keep their nodes and are not rendered again", async () => {
    const renderCode = vi.fn(({ code }: { code: string }) => <pre>{code}</pre>);
    const first = "```js\nlet a = 1;\n```\n\nFirst paragraph.\n\nSecond";
    const view = render(
      <AiProvider>
        <StreamingText streaming text={first} renderCode={renderCode} />
      </AiProvider>,
    );
    const paragraph = screen.getByText("First paragraph.");
    const code = screen.getByText("let a = 1;");
    const calls = renderCode.mock.calls.length;
    let text = first;
    for (const delta of [" para", "graph grows.", "\n\nThird **bo", "ld** text"]) {
      text += delta;
      view.rerender(
        <AiProvider>
          <StreamingText streaming text={text} renderCode={renderCode} />
        </AiProvider>,
      );
      await frame();
    }
    expect(screen.getByText("First paragraph.")).toBe(paragraph);
    expect(screen.getByText("let a = 1;")).toBe(code);
    expect(renderCode.mock.calls.length).toBe(calls);
    expect(screen.getByText("bold").localName).toBe("strong");
    expect(view.container.textContent).toContain("Second paragraph grows.");
  });

  it("renders every prefix of a stream without throwing or showing markers", async () => {
    const source =
      "# Plan\n\nRead [docs](https://example.com/docs) and **care*fully***.\n\n- one\n- `two`\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n```py\nprint('x')\n```\n";
    const view = render(<StreamingText streaming text="" />);
    for (let end = 1; end <= source.length; end += 1) {
      view.rerender(<StreamingText streaming text={source.slice(0, end)} />);
      await frame();
      expect(view.container.textContent).not.toContain("**");
      expect(view.container.textContent).not.toContain("```");
    }
    view.rerender(<StreamingText text={source} />);
    await frame();
    expect(screen.getByRole("heading", { name: "Plan" }).localName).toBe("h3");
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getByRole("link", { name: "docs (opens in a new tab)" })).toBeTruthy();
    // One render and one frame per character of the source: long by design, so its own time limit.
  }, 30_000);

  it("shows a caret only while streaming", async () => {
    const view = render(<StreamingText streaming text="Thinking" />);
    const caret = () => view.container.querySelector('[data-part="caret"]');
    expect(caret()?.getAttribute("aria-hidden")).toBe("true");
    expect(caret()?.parentElement?.localName).toBe("p");
    view.rerender(<StreamingText text="Thinking done." />);
    await frame();
    expect(caret()).toBeNull();
  });

  it("renders a citation through the slot, or as [n]", () => {
    const citations = [{ sourceId: "s1", end: 5 }];
    const plain = render(<StreamingText text="Fact. More." citations={citations} />);
    expect(plain.container.textContent).toBe("Fact.[1] More.");
    plain.unmount();
    render(
      <StreamingText
        text="Fact. More."
        citations={citations}
        renderCitation={(node) => <sup>source {node.sourceIds.join(",")}</sup>}
      />,
    );
    expect(screen.getByText("source s1").localName).toBe("sup");
  });

  it("an allowed image loads without a referrer", () => {
    render(
      <StreamingText
        text="![Chart](https://images.example/chart.png)"
        allowImage={(url) => url.host === "images.example"}
      />,
    );
    const image = screen.getByRole("img", { name: "Chart" });
    expect(image.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(image.getAttribute("loading")).toBe("lazy");
  });
});

describe("Message", () => {
  it("names the article by its author and renders its time and avatar", () => {
    render(
      <AiProvider>
        <Message role={assistant} authorName="Claude">
          <MessageAvatar src="/claude.png" />
          <MessageAuthor />
          <MessageTime dateTime="2026-12-17T09:30:00Z">09:30</MessageTime>
        </Message>
      </AiProvider>,
    );
    const article = screen.getByRole("article", { name: "Claude" });
    expect(article.getAttribute("data-role")).toBe("assistant");
    expect(screen.getByText("09:30").getAttribute("datetime")).toBe("2026-12-17T09:30:00Z");
    expect(article.querySelector("img")?.getAttribute("alt")).toBe("");
  });

  it("MessageBody renders text parts and reports a part type it has no renderer for", () => {
    configureDiagnostics({ silence: false });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const parts: MessagePart[] = [
      { type: "text", text: "**Hi**" },
      { type: "file", mediaType: "image/png", name: "a.png" },
      { type: "source", sourceId: "s1", title: "Docs" },
    ];
    render(
      <Message role={assistant}>
        <MessageBody parts={parts} render={{ source: (part) => <cite>{part.title}</cite> }} />
      </Message>,
    );
    expect(screen.getByText("Hi").localName).toBe("strong");
    expect(screen.getByText("Docs").localName).toBe("cite");
    expect(warn.mock.calls.flat().join(" ")).toContain("WUI204");
  });

  it("two messages with one id in a list report WUI202", () => {
    configureDiagnostics({ silence: false });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <MessageList count={2}>
        <Message id="same" index={0} role={user} />
        <Message id="same" index={1} role={assistant} />
      </MessageList>,
    );
    expect(warn.mock.calls.flat().join(" ")).toContain("WUI202");
  });
});

describe("MessageList", () => {
  it("renders on the server: every message, the newest the tab stop, Jump hidden, regions empty", () => {
    const html = renderToString(
      <MessageList count={2} moreHistory>
        <Message id="a" index={0} role={user}>
          <MessageAuthor />
        </Message>
        <Message id="b" index={1} role={assistant} status="streaming">
          <MessageAuthor />
          <StreamingText streaming text="Partial **bo" />
        </Message>
      </MessageList>,
    );
    const page = document.createElement("div");
    page.innerHTML = html;
    const [first, last] = Array.from(page.querySelectorAll("article"));
    expect(first?.getAttribute("tabindex")).toBe("-1");
    expect(last?.getAttribute("tabindex")).toBe("0");
    expect(last?.getAttribute("aria-busy")).toBe("true");
    expect(last?.querySelector('[data-part="caret"]')).not.toBeNull();
    expect(page.querySelector('[data-part="jumpToLatest"]')?.hasAttribute("hidden")).toBe(true);
    const regions = page.querySelectorAll('[data-wui-component="announcer"]');
    expect(regions).toHaveLength(2);
    expect(Array.from(regions, (region) => region.textContent).join("")).toBe("");
  });

  it("uses the provider above it rather than its own", () => {
    render(
      <AiProvider strings={{ "messageList.label": "Chat" }}>
        <MessageList count={0} />
      </AiProvider>,
    );
    expect(screen.getByRole("log", { name: "Chat" })).toBeTruthy();
    expect(document.querySelectorAll('[data-wui-component="announcer"]')).toHaveLength(2);
  });
});

describe("CodeBlock", () => {
  it("renders one line element per line and highlights once the stream ends", () => {
    const highlight = vi.fn((code: string) =>
      code.split("\n").map((line) => [{ text: line, className: "token", style: { color: "red" } }]),
    );
    const view = render(<CodeBlock code={"a\nb"} language="js" streaming highlight={highlight} />);
    expect(view.container.querySelectorAll('[data-part="line"]')).toHaveLength(2);
    expect(highlight).not.toHaveBeenCalled();
    view.rerender(<CodeBlock code={"a\nb\nc"} language="js" highlight={highlight} />);
    expect(highlight).toHaveBeenCalledTimes(1);
    const token = view.container.querySelector(".token") as HTMLElement;
    expect(token.style.color).toBe("red");
    expect(screen.getByText("js")).toBeTruthy();
  });
});
