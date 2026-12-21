import { describe, expect, it } from "vitest";
import { type Message, type MessagePart, numberSources, pairToolResults } from "../../ai";

describe("numberSources", () => {
  it("numbers source parts in order, then cited ids no part gives, each once", () => {
    const message: Message = {
      id: "m1",
      role: "assistant",
      parts: [
        { type: "text", text: "a", citations: [{ sourceId: "x" }, { sourceId: "s2" }] },
        { type: "source", sourceId: "s1", url: "https://one.example" },
        { type: "text", text: "b", citations: [{ sourceId: "y", end: 1 }, { sourceId: "x" }] },
        { type: "source", sourceId: "s2", title: "Two" },
      ],
    };
    expect([...numberSources(message)]).toEqual([
      ["s1", 1],
      ["s2", 2],
      ["x", 3],
      ["y", 4],
    ]);
  });

  it("is empty for a message with no sources", () => {
    expect(numberSources({ id: "m", role: "user", parts: [] }).size).toBe(0);
  });
});

describe("pairToolResults", () => {
  const call = (toolCallId: string): MessagePart => ({
    type: "tool-call",
    toolCallId,
    name: "search",
    status: "running",
    input: { q: toolCallId },
  });

  it("folds each result into its call: succeeded without an error, failed with one", () => {
    const parts: MessagePart[] = [
      { type: "text", text: "Looking." },
      call("a"),
      call("b"),
      { type: "tool-result", toolCallId: "a", output: { hits: 3 } },
      { type: "tool-result", toolCallId: "b", error: "timeout" },
    ];
    expect(pairToolResults(parts)).toEqual([
      { type: "text", text: "Looking." },
      { ...call("a"), status: "succeeded", output: { hits: 3 } },
      { ...call("b"), status: "failed", error: "timeout" },
    ]);
    // The parts given are not changed.
    expect(parts[1]).toEqual(call("a"));
  });

  it("finds a call whose result came first, and leaves a result with no call where it is", () => {
    const orphan: MessagePart = { type: "tool-result", toolCallId: "zz", output: 1 };
    expect(
      pairToolResults([{ type: "tool-result", toolCallId: "a", output: "ok" }, call("a"), orphan]),
    ).toEqual([{ ...call("a"), status: "succeeded", output: "ok" }, orphan]);
  });

  it("gives back the same array when there is nothing to fold", () => {
    const parts: MessagePart[] = [call("a"), { type: "text", text: "x" }];
    expect(pairToolResults(parts)).toBe(parts);
  });
});
