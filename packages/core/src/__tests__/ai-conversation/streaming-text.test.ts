import { afterEach, describe, expect, it, vi } from "vitest";
import { type Block, createStreamingTextController, type StreamingTextOptions } from "../../ai";
import { sentencesOf } from "../../ai/conversation/plain-text";
import { resetDiagnostics } from "../../diagnostics";
import { fakeClock, manualFrames, recordingAnnouncer } from "./helpers";

function setup(options: Partial<StreamingTextOptions> = {}) {
  const frames = manualFrames();
  const clock = fakeClock();
  const { announcer, said } = recordingAnnouncer();
  const controller = createStreamingTextController({
    id: "t",
    streaming: true,
    frame: frames.frame,
    scheduler: clock.scheduler,
    announcer,
    ...options,
  });
  return { controller, frames, clock, said };
}

const kinds = (blocks: readonly Block[]) => blocks.map((block) => block.kind);

afterEach(() => {
  resetDiagnostics();
  vi.restoreAllMocks();
});

describe("createStreamingTextController: feeding and frames", () => {
  it("parses the initial text at once, for the server", () => {
    const controller = createStreamingTextController({ id: "t", initialText: "# Hi\n\nThere" });
    expect(kinds(controller.getState().blocks)).toEqual(["heading", "paragraph"]);
    expect(controller.getRootProps().attributes).toMatchObject({
      "data-wui-component": "streaming-text",
      "data-part": "root",
      "data-state": "complete",
    });
  });

  it("tells subscribers at most once per frame, however many deltas arrive", () => {
    const { controller, frames } = setup();
    const listener = vi.fn();
    controller.subscribe(listener);
    controller.append("Hello");
    controller.append(", wor");
    controller.append("ld.");
    expect(listener).not.toHaveBeenCalled();
    expect(frames.pending()).toBe(1);
    frames.run();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(controller.getPlainText()).toBe("Hello, world.");
  });

  it("setText appends when the text grows, and parses again when it does not", () => {
    const { controller, frames } = setup();
    controller.setText("First para.\n\nSecond");
    frames.run();
    const first = controller.getState().blocks[0];
    controller.setText("First para.\n\nSecond grows");
    frames.run();
    expect(controller.getState().blocks[0]).toBe(first);
    controller.setText("Edited.");
    expect(controller.getState().blocks[0]).not.toBe(first);
    expect(controller.getPlainText()).toBe("Edited.");
  });

  it("keeps the identity of every closed block across deltas", () => {
    const { controller, frames } = setup();
    controller.append("One.\n\nTwo.\n\n- a\n- b\n\nThr");
    frames.run();
    const before = controller.getState().blocks;
    controller.append("ee, still going");
    frames.run();
    const after = controller.getState().blocks;
    expect(after.slice(0, 3)).toEqual(before.slice(0, 3));
    for (let index = 0; index < 3; index += 1) expect(after[index]).toBe(before[index]);
    expect(after[3]).not.toBe(before[3]);
  });

  it("syncStreaming(false) closes every block at once and drops the caret state", () => {
    const { controller, frames } = setup();
    controller.append("```js\ncode");
    frames.run();
    expect(controller.getState().blocks[0]?.stable).toBe(false);
    controller.syncStreaming(false);
    expect(frames.pending()).toBe(0);
    expect(controller.getState().streaming).toBe(false);
    expect(controller.getState().blocks.every((block) => block.stable)).toBe(true);
    expect(controller.getRootProps().attributes?.["data-state"]).toBe("complete");
  });

  it("reports WUI203 when text is appended after the stream ended", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { controller } = setup({ streaming: false });
    controller.append("late");
    expect(warn.mock.calls.flat().join(" ")).toContain("WUI203");
  });

  it("getSource is the Markdown as given, for Copy", () => {
    const { controller } = setup();
    controller.append("**bold** [x](https://a.example)");
    expect(controller.getSource()).toBe("**bold** [x](https://a.example)");
  });

  it("dispose cancels the pending frame", () => {
    const { controller, frames } = setup();
    controller.append("x");
    controller.dispose();
    expect(frames.pending()).toBe(0);
  });
});

describe("createStreamingTextController: parts", () => {
  it("marks blocks with their kind and whether they are stable", () => {
    const { controller } = setup({ streaming: false, initialText: "3. a\n4. b" });
    const [list] = controller.getBlocks();
    expect(controller.getBlockProps(list as Block).attributes).toMatchObject({
      "data-part": "block",
      "data-kind": "list",
      "data-stable": "",
      start: 3,
    });
  });

  it("a link: §11 attributes; a pending link has no href", () => {
    const { controller } = setup({ initialText: "[a](https://a.example/) [b](https://b.ex" });
    const [paragraph] = controller.getBlocks();
    const links =
      paragraph?.kind === "paragraph"
        ? paragraph.inlines.filter((node) => node.type === "link")
        : [];
    const [done, pending] = links.map((link) =>
      link.type === "link" ? controller.getLinkProps(link).attributes : undefined,
    );
    expect(done).toMatchObject({
      href: "https://a.example/",
      rel: "noopener noreferrer nofollow ugc",
      target: "_blank",
    });
    expect(pending).toMatchObject({ "data-pending": "" });
    expect(pending?.href).toBeUndefined();
    expect(controller.getNewTabText()).toBe("(opens in a new tab)");
  });

  it("the caret is hidden from assistive technology", () => {
    const { controller } = setup();
    expect(controller.getCaretProps().attributes).toMatchObject({
      "data-part": "caret",
      "aria-hidden": "true",
    });
  });

  it("reports WUI206 when allowImage admits any host", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setup({ allowImage: () => true });
    expect(warn.mock.calls.flat().join(" ")).toContain("WUI206");
  });

  it("places citations after their offset, numbered, and at the end when no offset is given", () => {
    const { controller } = setup({
      streaming: false,
      initialText: "Cats sleep. Dogs bark.",
      citations: [{ sourceId: "s1", end: 11 }, { sourceId: "s2" }, { sourceId: "s1" }],
    });
    const [paragraph] = controller.getBlocks();
    const nodes = paragraph?.kind === "paragraph" ? paragraph.inlines : [];
    expect(nodes.map((node) => node.type)).toEqual(["text", "citation", "text", "citation"]);
    const citations = nodes.filter((node) => node.type === "citation");
    expect(citations.map((node) => node.type === "citation" && node.numbers)).toEqual([
      [1],
      [2, 1],
    ]);
    expect(controller.getCitationText(citations[1] as never)).toBe("[2][1]");
  });

  it("numbers citations by the message's numbers when given", () => {
    const { controller } = setup({
      streaming: false,
      initialText: "Fact.",
      citations: [{ sourceId: "s9" }],
      sourceNumbers: new Map([["s9", 4]]),
    });
    const [paragraph] = controller.getBlocks();
    const last = paragraph?.kind === "paragraph" ? paragraph.inlines.at(-1) : undefined;
    expect(last?.type === "citation" && last.numbers).toEqual([4]);
  });

  it("projects plain text: code and tables as summaries once closed, links as their text", () => {
    const { controller } = setup({
      streaming: false,
      initialText:
        "See [the docs](https://a.example).\n\n```py\na\nb\n```\n\n| x | y |\n|---|---|\n| 1 | 2 |\n\n![chart](https://i.example/c.png)",
    });
    expect(controller.getPlainText()).toBe(
      "See the docs.\nCode, py, 2 lines\nTable, 2 columns, 1 rows\nImage: chart",
    );
  });
});

describe("createStreamingTextController: announcing (§4.2–4.3)", () => {
  it('says nothing in the "status" mode: the Message speaks the status', () => {
    const { controller, frames, clock, said } = setup();
    controller.append("One sentence. Two sentences. ");
    frames.run();
    clock.advance(5000);
    controller.syncStreaming(false);
    expect(said).toEqual([]);
  });

  it('"sentences": whole sentences only, in batches, the rest at the end', () => {
    const { controller, frames, clock, said } = setup({ announce: "sentences" });
    controller.append("The first sentence. The sec");
    frames.run();
    clock.advance(999);
    expect(said).toEqual([]);
    // No delta for 1000 ms: the complete sentences are flushed, the one in progress is not.
    clock.advance(1);
    expect(said).toEqual(["polite/content: The first sentence."]);
    controller.append("ond one. A third. And a fourth");
    frames.run();
    clock.advance(1000);
    // Never twice within the interval: the pause waits for it.
    expect(said).toHaveLength(1);
    clock.advance(500);
    expect(said).toEqual([
      "polite/content: The first sentence.",
      "polite/content: The second one. A third.",
    ]);
    controller.syncStreaming(false);
    expect(said.at(-1)).toBe("polite/content: And a fourth");
  });

  it('"sentences": a fast stream is read in larger batches, at most one per interval', () => {
    const { controller, frames, clock, said } = setup({ announce: "sentences" });
    for (let index = 1; index <= 12; index += 1) {
      controller.append(`Sentence ${index}. `);
      frames.run();
      clock.advance(250);
    }
    // 3000 ms of steady deltas: two batches, never one per sentence.
    expect(said.length).toBe(2);
    expect(said[0]).toMatch(/^polite\/content: Sentence 1\. .*Sentence 5\.$/);
  });

  it('"sentences": an open code block says nothing until closed, then its summary', () => {
    const { controller, frames, clock, said } = setup({ announce: "sentences" });
    controller.append("Here.\n\n```js\nlet a\n");
    frames.run();
    clock.advance(1500);
    expect(said).toEqual(["polite/content: Here."]);
    controller.append("```\n\nAfter.");
    frames.run();
    clock.advance(1500);
    expect(said[1]).toBe("polite/content: Code, js, 1 line");
  });

  it('"complete": the whole text once, at the end', () => {
    const { controller, frames, clock, said } = setup({ announce: "complete" });
    controller.append("All of **this**. And that.");
    frames.run();
    clock.advance(5000);
    expect(said).toEqual([]);
    controller.syncStreaming(false);
    expect(said).toEqual(["polite/content: All of this. And that."]);
  });

  it("history is never spoken: a complete text mounted as history says nothing", () => {
    const { said } = setup({
      streaming: false,
      announce: "complete",
      initialText: "Old answer.",
    });
    expect(said).toEqual([]);
  });

  it("a complete text that arrived live is spoken whole", () => {
    const { controller, said } = setup({
      streaming: false,
      announce: "sentences",
      initialText: "New answer. In full.",
    });
    controller.arrived();
    expect(said).toEqual(["polite/content: New answer. In full."]);
  });

  it('"off" never speaks (reasoning)', () => {
    const { controller, frames, clock, said } = setup({ announce: "off" });
    controller.append("Thinking about it. More.");
    frames.run();
    clock.advance(5000);
    controller.syncStreaming(false);
    expect(said).toEqual([]);
  });
});

describe("sentencesOf", () => {
  it("keeps each sentence's trailing space, and the last one even when incomplete", () => {
    expect(sentencesOf("One. Two! Three", "en")).toEqual(["One. ", "Two! ", "Three"]);
  });

  it("splits Chinese and Japanese full stops", () => {
    expect(sentencesOf("你好。再见！", "zh").length).toBe(2);
  });

  it("falls back to punctuation when Intl.Segmenter is missing", () => {
    const original = (Intl as { Segmenter?: unknown }).Segmenter;
    (Intl as { Segmenter?: unknown }).Segmenter = undefined;
    try {
      expect(sentencesOf("One. Two? 三。Four", "en")).toEqual(["One. ", "Two? ", "三。Four"]);
    } finally {
      (Intl as { Segmenter?: unknown }).Segmenter = original;
    }
  });
});

describe("createStreamingTextController: caret", () => {
  it("is drawn in the last paragraph or heading while streaming, else after the blocks", () => {
    const { controller } = setup({ initialText: "Hello" });
    expect(controller.getCaretBlock()?.kind).toBe("paragraph");
    controller.setText("Hello\n\n```js\nx");
    expect(controller.getCaretBlock()).toBeUndefined();
    controller.syncStreaming(false);
    controller.setText("Hello");
    expect(controller.getCaretBlock()).toBeUndefined();
  });
});
