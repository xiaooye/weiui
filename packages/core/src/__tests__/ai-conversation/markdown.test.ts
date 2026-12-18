import { describe, expect, it } from "vitest";
import {
  type Block,
  createMarkdownStream,
  fenceCode,
  type InlineNode,
  type MarkdownSettings,
  parseMarkdown,
  sanitizeSource,
  tableCellAlign,
  tightItemInlines,
} from "../../ai/conversation/markdown";

/** The blocks of `text` while it is still streaming (its end is the stream's end). */
function open(text: string, settings: MarkdownSettings = {}): readonly Block[] {
  const stream = createMarkdownStream(settings);
  stream.append(sanitizeSource(text));
  return stream.blocks();
}

/** Inline nodes as a compact string: `**x**` for strong, `<a href>` for links… */
function show(nodes: readonly InlineNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "text":
          return node.text;
        case "code":
          return `\`${node.text}\``;
        case "strong":
          return `<b>${show(node.children)}</b>`;
        case "emphasis":
          return `<i>${show(node.children)}</i>`;
        case "strike":
          return `<s>${show(node.children)}</s>`;
        case "break":
          return "<br>";
        case "link":
          return node.pending
            ? `<a pending>${show(node.children)}</a>`
            : `<a ${node.href}${node.host ? ` (${node.host})` : ""}>${show(node.children)}</a>`;
        case "citation":
          return `[${node.numbers.join(",")}]`;
        case "imageText":
          return `<imgtext ${node.alt}>`;
        case "image":
          return `<img ${node.src} ${node.alt}>`;
      }
      return "";
    })
    .join("");
}

/** A block, then its content, compactly. */
function describeBlock(block: Block): string {
  switch (block.kind) {
    case "paragraph":
      return `p:${show(block.inlines)}`;
    case "heading":
      return `h${block.level}:${show(block.inlines)}`;
    case "code":
      return `code(${block.language ?? ""}${block.closed ? "" : ",open"}):${block.lines.join("\\n")}`;
    case "blockquote":
      return `quote[${block.blocks.map(describeBlock).join(" | ")}]`;
    case "list":
      return `${block.ordered ? `ol${block.start}` : "ul"}${block.tight ? "" : "-loose"}[${block.items
        .map((item) => item.blocks.map(describeBlock).join(" + "))
        .join(" ; ")}]`;
    case "table":
      return `table(${block.align.join(",")}${block.closed ? "" : ",open"})[${block.head
        .map((cell) => show(cell.inlines))
        .join(
          "|",
        )}${block.rows.map((row) => ` / ${row.cells.map((cell) => show(cell.inlines)).join("|")}`).join("")}]`;
    case "thematicBreak":
      return "hr";
  }
}

const describeAll = (blocks: readonly Block[]) => blocks.map(describeBlock);
const inline = (text: string) => describeAll(parseMarkdown(text));

describe("parseMarkdown: supported syntax", () => {
  it("headings are offset by two and capped at h6", () => {
    expect(inline("# One\n## Two\n#### Four\n###### Six")).toEqual([
      "h3:One",
      "h4:Two",
      "h6:Four",
      "h6:Six",
    ]);
    expect(describeAll(parseMarkdown("# One", { headingOffset: 0 }))).toEqual(["h1:One"]);
  });

  it("emphasis, strong, strikethrough and inline code", () => {
    expect(inline("a *b* __c__ ***d*** ~~e~~ `f*g*`")).toEqual([
      "p:a <i>b</i> <b>c</b> <i><b>d</b></i> <s>e</s> `f*g*`",
    ]);
    expect(inline("snake_case_name and 2*3*4")).toEqual(["p:snake_case_name and 2<i>3</i>4"]);
  });

  it("fenced code keeps its language when it is safe, and its lines", () => {
    expect(inline("```ts\nconst a = 1;\nconst b = 2;\n```")).toEqual([
      "code(ts):const a = 1;\\nconst b = 2;",
    ]);
    expect(inline("```<script>\nx\n```")).toEqual(["code():x"]);
    expect(inline("~~~\na\n~~~")).toEqual(["code():a"]);
  });

  it("lists: tight, loose, ordered with a start, nested", () => {
    expect(inline("- a\n- b\n  - c\n  - d\n- e")).toEqual(["ul[p:a ; p:b + ul[p:c ; p:d] ; p:e]"]);
    expect(inline("3. three\n4. four")).toEqual(["ol3[p:three ; p:four]"]);
    expect(inline("- a\n\n- b")).toEqual(["ul-loose[p:a ; p:b]"]);
    expect(inline("- a\n* b")).toEqual(["ul[p:a]", "ul[p:b]"]);
  });

  it("blockquotes, thematic breaks and paragraphs", () => {
    expect(inline("> quoted\n> more\n\n---\n\ntext\nsame paragraph")).toEqual([
      "quote[p:quoted\nmore]",
      "hr",
      "p:text\nsame paragraph",
    ]);
  });

  it("GFM tables with alignment", () => {
    expect(inline("| a | b | c |\n|:--|:-:|--:|\n| 1 | **2** | 3 |\n| x |")).toEqual([
      "table(start,center,end)[a|b|c / 1|<b>2</b>|3 / x||]",
    ]);
  });

  it("links, autolinks and bare URLs", () => {
    expect(inline("[docs](https://example.com/a) and <https://example.com/b>")).toEqual([
      "p:<a https://example.com/a>docs</a> and <a https://example.com/b>https://example.com/b</a>",
    ]);
    expect(inline("see https://example.com/x.")).toEqual([
      "p:see <a https://example.com/x>https://example.com/x</a>.",
    ]);
    expect(inline("mail <me@example.com>")).toEqual([
      "p:mail <a mailto:me@example.com>me@example.com</a>",
    ]);
  });

  it("hard breaks: two trailing spaces or a backslash", () => {
    expect(inline("one  \ntwo\\\nthree")).toEqual(["p:one<br>two<br>three"]);
  });

  it("shows the host when a link's text names another one", () => {
    expect(inline("[paypal.com](https://evil.example/login)")).toEqual([
      "p:<a https://evil.example/login (evil.example)>paypal.com</a>",
    ]);
    expect(inline("[example.com](https://www.example.com/)")).toEqual([
      "p:<a https://www.example.com/>example.com</a>",
    ]);
    expect(describeAll(parseMarkdown("[x](https://a.example/)", { linkHost: "always" }))).toEqual([
      "p:<a https://a.example/ (a.example)>x</a>",
    ]);
  });

  it("marks links that open a new tab, and not mailto", () => {
    const [block] = parseMarkdown("[a](https://a.example/) [m](mailto:x@y.z)");
    const links = block?.kind === "paragraph" ? block.inlines.filter((n) => n.type === "link") : [];
    expect(links.map((link) => link.type === "link" && link.newTab)).toEqual([true, false]);
    const [self] = parseMarkdown("[a](https://a.example/)", { linkTarget: "_self" });
    expect(
      self?.kind === "paragraph" && self.inlines[0]?.type === "link" && self.inlines[0].newTab,
    ).toBe(false);
  });
});

describe("parseMarkdown: everything is untrusted", () => {
  it("raw HTML is text as typed", () => {
    expect(inline('<img src=x onerror="alert(1)"> <b>bold</b>')).toEqual([
      'p:<img src=x onerror="alert(1)"> <b>bold</b>',
    ]);
  });

  it("an unsafe or relative link renders its text only", () => {
    expect(inline("[x](javascript:alert(1)) [y](/relative) [z](data:text/html,hi)")).toEqual([
      "p:x y z",
    ]);
    expect(inline("[x](https://user:pw@example.com/)")).toEqual(["p:x"]);
  });

  it("an image is text, unless allowImage admits its URL", () => {
    expect(inline("![a cat](https://img.example/cat.png)")).toEqual(["p:<imgtext a cat>"]);
    const allowed = parseMarkdown("![a cat](https://img.example/cat.png)", {
      allowImage: (url) => url.hostname === "img.example",
    });
    expect(describeAll(allowed)).toEqual(["p:<img https://img.example/cat.png a cat>"]);
  });

  it("a private-use character cannot pose as a citation marker", () => {
    const forged = `a${String.fromCharCode(0xe000)}b`;
    const blocks = parseMarkdown(forged, {
      citation: () => ({ type: "citation", sourceIds: ["s"], numbers: [1] }),
    });
    expect(describeAll(blocks)).toEqual(["p:a�b"]);
  });

  it("indented code, setext headings and reference links stay text", () => {
    expect(inline("Title\n===\n\n[x][ref]\n\n[ref]: https://a.example")).toEqual([
      "p:Title\n===",
      "p:[x][ref]",
      "p:[ref]: <a https://a.example/>https://a.example</a>",
    ]);
  });
});

describe("streaming: the tail rules (§3), one per row", () => {
  it("fence opened, not closed: a code block still streaming, its language once the info line ends", () => {
    expect(describeAll(open("```py\nprint(1)\nprint("))).toEqual([
      "code(py,open):print(1)\\nprint(",
    ]);
  });

  it("fence info line not yet ended: nothing for this block", () => {
    expect(describeAll(open("Intro\n\n```py"))).toEqual(["p:Intro"]);
  });

  it("a line starting | before the delimiter row is held; a table once it comes, else a paragraph", () => {
    expect(describeAll(open("| a | b |"))).toEqual([]);
    expect(describeAll(open("| a | b |\n"))).toEqual([]);
    expect(describeAll(open("| a | b |\n|--"))).toEqual([]);
    expect(describeAll(open("| a | b |\n|---|---|\n"))).toEqual(["table(,,open)[a|b]"]);
    expect(describeAll(open("| a | b |\nnot a table\n"))).toEqual(["p:| a | b |\nnot a table"]);
  });

  it("table rows after the delimiter: complete rows, the row in progress held", () => {
    expect(describeAll(open("| a | b |\n|---|---|\n| 1 | 2 |\n| 3 |"))).toEqual([
      "table(,,open)[a|b / 1|2]",
    ]);
  });

  it("[text](partial-url: a pending link without href; then a link if the URL passes, else text", () => {
    expect(describeAll(open("see [docs](https://exa"))).toEqual(["p:see <a pending>docs</a>"]);
    expect(describeAll(open("see [docs](https://example.com) now"))).toEqual([
      "p:see <a https://example.com/>docs</a> now",
    ]);
    expect(describeAll(open("see [docs](javascript:x) now"))).toEqual(["p:see docs now"]);
  });

  it("[text without ]: the text, bracket hidden; literal [text at the end", () => {
    expect(describeAll(open("see [the do"))).toEqual(["p:see the do"]);
    expect(inline("see [the do")).toEqual(["p:see [the do"]);
  });

  it("unclosed **, *, _, ~~ and ` are styled as if closed", () => {
    expect(describeAll(open("a **bold"))).toEqual(["p:a <b>bold</b>"]);
    expect(describeAll(open("a *it"))).toEqual(["p:a <i>it</i>"]);
    expect(describeAll(open("a _it"))).toEqual(["p:a <i>it</i>"]);
    expect(describeAll(open("a ~~gone"))).toEqual(["p:a <s>gone</s>"]);
    expect(describeAll(open("a `co"))).toEqual(["p:a `co`"]);
    expect(describeAll(open("a **bold*"))).toEqual(["p:a <b>bold</b>"]);
    // Once the stream is over, CommonMark's result: the markers are text.
    expect(inline("a **bold")).toEqual(["p:a **bold"]);
  });

  it("lone trailing *, _, ~, `; # before a space; - and 1. at line start are hidden", () => {
    expect(describeAll(open("word *"))).toEqual(["p:word "]);
    expect(describeAll(open("word _"))).toEqual(["p:word "]);
    expect(describeAll(open("word ~"))).toEqual(["p:word "]);
    expect(describeAll(open("word `"))).toEqual(["p:word "]);
    expect(describeAll(open("Intro\n\n#"))).toEqual(["p:Intro"]);
    expect(describeAll(open("Intro\n\n## "))).toEqual(["p:Intro"]);
    expect(describeAll(open("Intro\n\n-"))).toEqual(["p:Intro"]);
    expect(describeAll(open("Intro\n\n1."))).toEqual(["p:Intro"]);
    expect(describeAll(open("- a\n-"))).toEqual(["ul[p:a]"]);
  });

  it("<tag> is text as typed", () => {
    expect(describeAll(open("a <div> b"))).toEqual(["p:a <div> b"]);
  });

  it("an autolink in progress hides its scheme, then is a pending link", () => {
    expect(describeAll(open("go <htt"))).toEqual(["p:go "]);
    expect(describeAll(open("go <https://exa"))).toEqual(["p:go <a pending>https://exa</a>"]);
  });

  it("a bare URL still streaming is text until it ends", () => {
    expect(describeAll(open("go https://exa"))).toEqual(["p:go https://exa"]);
    expect(describeAll(open("go https://example.com "))).toEqual([
      "p:go <a https://example.com/>https://example.com</a> ",
    ]);
  });
});

/** Text with every construct, to stream in pieces. */
const SAMPLE = [
  "# Plan",
  "",
  "Here is **the plan**, with `code` and a [link](https://example.com/docs).",
  "It continues  ",
  "after a break.",
  "",
  "1. First *step*",
  "2. Second step",
  "   - nested ~~old~~ item",
  "   - another",
  "",
  "> A quote",
  "> with two lines",
  "",
  "| Name | Value |",
  "|:-----|------:|",
  "| a    | 1     |",
  "| b    | 2     |",
  "",
  "```ts",
  "const x = 1;",
  "console.log(x);",
  "```",
  "",
  "---",
  "",
  "Done <b>now</b> ![img](https://i.example/x.png) and https://example.org/path.",
].join("\n");

function chunks(text: string, sizes: readonly number[]): string[] {
  const out: string[] = [];
  let at = 0;
  let index = 0;
  while (at < text.length) {
    const size = sizes[index % sizes.length] ?? 1;
    out.push(text.slice(at, at + size));
    at += size;
    index += 1;
  }
  return out;
}

describe("streaming: incremental parsing", () => {
  it("streamed in any pieces, ends with exactly the blocks of the whole text", () => {
    const whole = JSON.stringify(parseMarkdown(SAMPLE));
    for (const sizes of [[1], [2, 3], [7], [13, 1, 5], [SAMPLE.length]]) {
      const stream = createMarkdownStream({});
      for (const piece of chunks(SAMPLE, sizes)) {
        stream.append(piece);
        stream.blocks();
      }
      stream.setFinal(true);
      expect(JSON.stringify(stream.blocks())).toBe(whole);
    }
  });

  it("every prefix renders without throwing", () => {
    for (let end = 0; end <= SAMPLE.length; end += 1)
      expect(() => open(SAMPLE.slice(0, end))).not.toThrow();
  });

  it("a closed block is the same object for the rest of the stream", () => {
    const stream = createMarkdownStream({});
    const seen = new Map<string, Block>();
    for (const piece of chunks(SAMPLE, [3])) {
      stream.append(piece);
      for (const block of stream.blocks()) {
        const before = seen.get(block.key);
        if (before?.stable) expect(block).toBe(before);
        seen.set(block.key, block);
      }
    }
    // Only the open end is unstable: at most the last block and the one before it.
    const blocks = stream.blocks();
    expect(blocks.slice(0, -2).every((block) => block.stable)).toBe(true);
  });

  it("appending a delta leaves every earlier block as it was (node identity)", () => {
    const stream = createMarkdownStream({});
    stream.append("First paragraph.\n\nSecond paragraph.\n\nThird is stream");
    const before = stream.blocks();
    stream.append("ing on and on");
    const after = stream.blocks();
    expect(after[0]).toBe(before[0]);
    expect(after[1]).toBe(before[1]);
    expect(after[2]).not.toBe(before[2]);
    expect(describeBlock(after[2] as Block)).toBe("p:Third is streaming on and on");
  });

  it("a code block streams line by line: closed lines keep their strings, the open line grows", () => {
    const stream = createMarkdownStream({});
    stream.append("```js\nline one\nline tw");
    const first = stream.blocks()[0];
    stream.append("o\nline three");
    const second = stream.blocks()[0];
    expect(first?.kind === "code" && first.lines).toEqual(["line one", "line tw"]);
    expect(second?.kind === "code" && second.lines).toEqual(["line one", "line two", "line three"]);
  });

  it("list items and table rows that did not change are reused while their block streams", () => {
    const stream = createMarkdownStream({});
    stream.append("- one\n- two\n- thr");
    const before = stream.blocks()[0];
    stream.append("ee");
    const after = stream.blocks()[0];
    expect(before?.kind === "list" && after?.kind === "list").toBe(true);
    if (before?.kind === "list" && after?.kind === "list") {
      expect(after.items[0]).toBe(before.items[0]);
      expect(after.items[1]).toBe(before.items[1]);
      expect(after.items[2]).not.toBe(before.items[2]);
    }
    const table = createMarkdownStream({});
    table.append("| a |\n|---|\n| 1 |\n| 2 |\n| 3");
    const rowsBefore = table.blocks()[0];
    table.append(" |\n");
    const rowsAfter = table.blocks()[0];
    if (rowsBefore?.kind === "table" && rowsAfter?.kind === "table") {
      expect(rowsAfter.rows[0]).toBe(rowsBefore.rows[0]);
      expect(rowsAfter.rows).toHaveLength(3);
    } else expect.unreachable("both are tables");
  });

  it("every inline, cell and row has a key from the parser, unique among its siblings, kept while settled", () => {
    const keysOf = (nodes: readonly InlineNode[]): string[] =>
      nodes.flatMap((node) => [node.key, ...("children" in node ? keysOf(node.children) : [])]);
    const [paragraph] = parseMarkdown("A **b *c*** [d](https://example.com) `e`");
    expect(paragraph?.kind === "paragraph" && keysOf(paragraph.inlines)).toEqual([
      "n0",
      "n1",
      "n1.0",
      "n1.1",
      "n1.1.0",
      "n2",
      "n3",
      "n3.0",
      "n4",
      "n5",
    ]);
    const [table] = parseMarkdown("| a | b |\n|---|---|\n| 1 | 2 |");
    if (table?.kind !== "table") expect.unreachable("a table");
    else {
      expect(table.head.map((cell) => cell.key)).toEqual(["c0", "c1"]);
      expect(table.rows.map((row) => row.cells.map((cell) => cell.key))).toEqual([["c0", "c1"]]);
    }
    const stream = createMarkdownStream({});
    stream.append("Settled *one*.\n\nOpen **tw");
    const before = stream.blocks();
    stream.append("o** more");
    const after = stream.blocks();
    expect(after[0]).toBe(before[0]);
    const open = after[1];
    expect(open?.kind === "paragraph" && open.inlines.map((node) => node.key)).toEqual([
      "n0",
      "n1",
      "n2",
    ]);
  });

  it("the end closes every block: unresolved markers become literal text", () => {
    const stream = createMarkdownStream({});
    stream.append("```\ncode\n\na **bold and [link");
    expect(describeAll(stream.blocks())).toEqual(["code(,open):code\\n\\na **bold and [link"]);
    stream.reset("Intro\n\na **bold and [link");
    expect(describeAll(stream.blocks())).toEqual(["p:Intro", "p:a <b>bold and link</b>"]);
    stream.setFinal(true);
    expect(describeAll(stream.blocks())).toEqual(["p:Intro", "p:a **bold and [link"]);
    expect(stream.blocks().every((block) => block.stable)).toBe(true);
  });

  it("markdown: false renders literal text in paragraphs, line breaks kept", () => {
    expect(
      describeAll(parseMarkdown("# not a heading\n*not em*\n\n<b>x</b>", { markdown: false })),
    ).toEqual(["p:# not a heading<br>*not em*", "p:<b>x</b>"]);
  });
});

describe("rendering helpers", () => {
  it("a fence's code, a column's alignment, a tight item's text", () => {
    const [fence, table, tight, loose] = parseMarkdown(
      "```py\na\nb\n```\n\n| a | b |\n|:-:|--:|\n| 1 | 2 |\n\n- one\n- two\n\nend\n\n- x\n\n  y",
    );
    expect(fence?.kind === "code" && fenceCode(fence)).toBe("a\nb");
    expect(
      table?.kind === "table" && [0, 1].map((column) => tableCellAlign(table, column)),
    ).toEqual(["center", "end"]);
    if (tight?.kind !== "list") throw new Error("a list");
    expect(tightItemInlines(tight, tight.items[0] as never)?.[0]).toMatchObject({ text: "one" });
    expect(loose?.kind).toBe("paragraph");
  });
});
