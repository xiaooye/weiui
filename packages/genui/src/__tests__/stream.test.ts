import { describe, expect, it } from "vitest";
import type { GenDocumentInput, GenNode, GenTree } from "../format";
import { PartialJson } from "../partial-json";
import { createDocumentStream } from "../stream";
import { validateDocument } from "../validate";
import { catalog, documents } from "./fixtures/documents";

/**
 * What is wrong with a tree, as `where: …` lines: a node not the catalog's, a prop its entry does
 * not have, an edge to a node its parent does not accept, or to no node once the stream is done;
 * with `clean`, any error. Plain checks, not an `expect` each: the tests that check the tree after
 * every character check it some 10⁵ times, and an `expect` per node and prop was most of their time.
 */
function treeProblems(tree: GenTree, where: string, clean = false): string[] {
  const problems: string[] = [];
  if (clean && tree.errors.length > 0) problems.push(`${where}: ${JSON.stringify(tree.errors)}`);
  if (tree.root !== undefined && tree.nodes.size > 0 && !tree.nodes.has(tree.root))
    problems.push(`${where}: no root ${tree.root}`);
  for (const node of tree.nodes.values()) {
    const entry = catalog.components.get(node.component);
    if (entry === undefined) {
      problems.push(`${where}: ${node.component}`);
      continue;
    }
    for (const key of Object.keys(node.props))
      if (entry.props[key] === undefined) problems.push(`${where}: ${node.id}.${key}`);
    if (typeof node.children !== "string") {
      for (const child of node.children) {
        const found = tree.nodes.get(child);
        if (found === undefined) {
          if (tree.status !== "streaming") problems.push(`${where}: dangling ${child}`);
        } else if (!entry.accepts.has(found.component))
          problems.push(`${where}: ${child} in ${node.id}`);
      }
    }
  }
  return problems;
}

/** Every node is the catalog's, every edge goes to a node or a child not yet written. */
function expectValidTree(tree: GenTree, where: string) {
  expect(treeProblems(tree, where)).toEqual([]);
}

const settled = (tree: GenTree) =>
  [...tree.nodes.entries()].map(([id, node]) => [id, { ...node, streaming: false }]);

const texts = (doc: GenDocumentInput) => ({
  pretty: JSON.stringify(doc, null, 2),
  compact: JSON.stringify(doc),
});

describe("createDocumentStream", () => {
  for (const [name, doc] of Object.entries(documents)) {
    for (const [format, text] of Object.entries(texts(doc))) {
      it(`yields a valid tree after every character of the ${name} (${format})`, () => {
        const stream = createDocumentStream(catalog);
        const problems: string[] = [];
        for (let i = 0; i < text.length; i++)
          problems.push(...treeProblems(stream.push(text[i] as string), `${name}@${i}`, true));
        expect(problems).toEqual([]);
        const final = stream.end();
        expect(final.status).toBe("complete");
        expect(final.errors).toEqual([]);
        expect(settled(final)).toEqual(settled(validateDocument(doc, catalog).tree as GenTree));
        for (const node of final.nodes.values()) expect(node.streaming).toBe(false);
      });
    }
  }

  it("yields a valid tree when cut at any character, and the same tree when resumed", () => {
    const doc = documents.settingsPanel;
    const text = JSON.stringify(doc);
    const expected = settled(validateDocument(doc, catalog).tree as GenTree);
    const problems: string[] = [];
    for (let cut = 0; cut <= text.length; cut++) {
      const stream = createDocumentStream(catalog);
      problems.push(...treeProblems(stream.push(text.slice(0, cut)), `cut@${cut}`, true));
      stream.push(text.slice(cut));
      expect(settled(stream.end())).toEqual(expected);
    }
    expect(problems).toEqual([]);
  });

  it("gives the same tree whatever the chunk sizes", () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };
    for (const doc of Object.values(documents)) {
      const text = JSON.stringify(doc, null, 1);
      const expected = settled(validateDocument(doc, catalog).tree as GenTree);
      for (let run = 0; run < 20; run++) {
        const stream = createDocumentStream(catalog);
        for (let i = 0; i < text.length; ) {
          const size = 1 + Math.floor(random() * 40);
          stream.push(text.slice(i, i + size));
          i += size;
        }
        expect(settled(stream.end())).toEqual(expected);
      }
    }
  });

  it("keeps a settled node the same object until the end", () => {
    const text = JSON.stringify(documents.cardList);
    const stream = createDocumentStream(catalog);
    const first = new Map<string, GenNode>();
    let changes = 0;
    for (let i = 0; i < text.length; i++) {
      const tree = stream.push(text[i] as string);
      for (const [id, node] of tree.nodes) {
        const before = first.get(id);
        if (before === undefined) {
          if (!node.streaming) first.set(id, node);
          continue;
        }
        if (before !== node) changes++;
      }
    }
    const final = stream.end();
    for (const [id, node] of first) expect(final.nodes.get(id), id).toBe(node);
    expect(changes).toBe(0);
    expect(first.size).toBe(documents.cardList.nodes.length);
  });

  it("shows text as it grows, and a node once a field past its when and each begins", () => {
    const stream = createDocumentStream(catalog);
    stream.push(
      '{"version":1,"root":"r","nodes":[{"id":"r","component":"Stack","children":["h"]},',
    );
    let tree = stream.push('{"id":"h","compo');
    expect(tree.nodes.has("h")).toBe(false);
    tree = stream.push('nent":"Heading"');
    // when or each may still come: shown now, it could show what it should not, or once only.
    expect(tree.nodes.has("h")).toBe(false);
    tree = stream.push(',"children":"Hel');
    expect(tree.nodes.get("h")?.streaming).toBe(true);
    expect(tree.nodes.get("h")?.children).toBe("Hel");
    tree = stream.push('lo"');
    expect(tree.nodes.get("h")?.children).toBe("Hello");
  });

  it("holds back a value that is not valid until complete: enums, URLs, child ids", () => {
    const stream = createDocumentStream(catalog);
    stream.push(
      '{"version":1,"root":"r","nodes":[{"id":"r","component":"Stack","children":["a","b"]},',
    );
    let tree = stream.push('{"id":"a","component":"Button","props":{"variant":"out');
    expect(tree.nodes.get("a")?.props).toEqual({});
    expect(tree.errors).toEqual([]);
    tree = stream.push('line"}},{"id":"b","component":"Link","props":{"href":"javascript:al');
    expect(tree.nodes.get("a")?.props).toEqual({ variant: "outline" });
    expect(tree.nodes.get("b")?.props).toEqual({});
    tree = stream.push('ert(1)"},"children":"x"}');
    expect(tree.nodes.get("b")?.props).toEqual({});
    expect(tree.errors.map((e) => e.code)).toEqual(["unsafe-url"]);
    // A child id half written is not listed until it is whole.
    const ids = createDocumentStream(catalog);
    tree = ids.push(
      '{"version":1,"root":"r","nodes":[{"id":"r","component":"Stack","children":["fir',
    );
    expect(tree.nodes.get("r")?.children).toEqual([]);
    tree = ids.push('st"');
    expect(tree.nodes.get("r")?.children).toEqual(["first"]);
  });

  it("reads past prose and a code fence before the document", () => {
    const stream = createDocumentStream(catalog);
    stream.push("Here is the interface:\n```json\n");
    stream.push(JSON.stringify(documents.cardList));
    stream.push("\n```\nAnything else?");
    const tree = stream.end();
    expect(tree.errors).toEqual([]);
    expect(tree.nodes.size).toBe(documents.cardList.nodes.length);
  });

  it("never throws on a truncated or broken stream, and reports it", () => {
    const text = JSON.stringify(documents.contactForm);
    const truncated = createDocumentStream(catalog);
    truncated.push(text.slice(0, Math.floor(text.length / 2)));
    const cut = truncated.end();
    expect(cut.status).toBe("complete");
    expect(cut.errors.map((e) => e.code)).toContain("dangling-child");
    expectValidTree(cut, "truncated");

    const broken = createDocumentStream(catalog);
    const before = broken.push(
      '{"version":1,"root":"r","nodes":[{"id":"r","component":"Text","children":"hi"}',
    );
    const after = broken.push(" ,, ]}");
    expect(after.errors.map((e) => e.code)).toEqual(["invalid-json"]);
    expect([...after.nodes.keys()]).toEqual([...before.nodes.keys()]);
    expect(() => broken.end()).not.toThrow();

    const nothing = createDocumentStream(catalog);
    expect(nothing.end().errors.map((e) => e.code)).toEqual(["invalid-document"]);
  });

  it("stops reading past the size limit", () => {
    const stream = createDocumentStream(catalog);
    stream.push('{"version":1,"root":"r","nodes":[{"id":"r","component":"Text","children":"');
    const tree = stream.push("x".repeat(catalog.limits.maxDocumentChars));
    expect(tree.errors.map((e) => e.code)).toContain("document-too-large");
  });

  it("reads 100 000 streamed nodes without trouble, keeping the first 500", () => {
    const stream = createDocumentStream(catalog);
    stream.push(
      '{"version":1,"root":"r","nodes":[{"id":"r","component":"Stack","children":["n0"]}',
    );
    const started = performance.now();
    let chunk = "";
    for (let i = 0; i < 100_000; i++) {
      chunk += `,{"id":"n${i}","component":"Text","children":"x"}`;
      if (chunk.length > 50_000) {
        stream.push(chunk);
        chunk = "";
      }
    }
    stream.push(`${chunk}]}`);
    const tree = stream.end();
    expect(tree.errors.map((e) => e.code)).toContain("too-many-nodes");
    expect(performance.now() - started).toBeLessThan(5000);
  });
});

describe("PartialJson", () => {
  it("builds own properties for __proto__ and never touches a prototype", () => {
    const parser = new PartialJson();
    parser.push(
      '{"__proto__":{"polluted":true},"a":{"constructor":{"prototype":{"polluted":true}}}}',
    );
    const root = parser.root as Record<string, unknown>;
    expect(Object.getPrototypeOf(root)).toBe(Object.prototype);
    expect(Object.hasOwn(root, "__proto__")).toBe(true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("decodes escapes split across chunks", () => {
    const parser = new PartialJson();
    for (const char of '["a\\n\\u00e9\\"b", -1.5e2, true, null]') parser.push(char);
    expect(parser.root).toEqual(['a\né"b', -150, true, null]);
    expect(parser.done).toBe(true);
  });

  it("stops at nesting deeper than 64", () => {
    const parser = new PartialJson();
    parser.push("[".repeat(1000));
    expect(parser.error).toMatch(/deeper/);
  });
});
