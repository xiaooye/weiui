import { describe, expect, it, vi } from "vitest";
import { createActionDispatcher } from "../actions";
import { canonicalize, toDocument } from "../canonical";
import type { GenDocumentInput, GenTree } from "../format";
import { createPatchStream } from "../stream";
import { toPlainText } from "../text";
import { validateDocument } from "../validate";
import { catalog, documents } from "./fixtures/documents";

const minimal = (extra: Record<string, unknown> = {}, node: Record<string, unknown> = {}) => ({
  version: "1.1",
  root: "t",
  nodes: [{ id: "t", component: "Text", children: "Hi", ...node }],
  ...extra,
});

describe("versions", () => {
  it("reads 1, 1.0 and 1.1 alike", () => {
    for (const version of [1, "1", "1.0", "1.1"]) {
      expect(validateDocument(minimal({ version }), catalog).errors).toEqual([]);
    }
  });

  it("ignores, with a warning, what a newer minor version adds", () => {
    const result = validateDocument(
      minimal(
        { version: "1.7", theme: "dark" },
        { tooltip: "x", bind: { children: { op: "shout", args: [] } } },
      ),
      catalog,
    );
    expect(result.ok).toBe(true);
    expect(result.errors.map((error) => [error.code, error.severity, error.path])).toEqual([
      ["unknown-field", "warning", "theme"],
      ["unknown-field", "warning", "nodes.t.tooltip"],
      ["unknown-field", "warning", "nodes.t.bind.children.op"],
    ]);
    expect(result.tree?.minor).toBe(7);
    const strict = validateDocument(minimal({ version: "1.1", theme: "dark" }), catalog);
    expect(strict.errors.map((error) => [error.code, error.severity])).toEqual([
      ["invalid-document", "error"],
    ]);
  });

  it("rejects another major version with a typed error, and a malformed one with a hint", () => {
    for (const version of [2, "2.0", 0]) {
      const result = validateDocument(minimal({ version }), catalog);
      expect(result.tree).toBeUndefined();
      expect(result.errors.map((error) => error.code)).toEqual(["unsupported-version"]);
    }
    for (const version of ["1.x", "01", 1.5, null, "1.1.1", "１"]) {
      const result = validateDocument(minimal({ version }), catalog);
      expect(result.errors.map((error) => error.code)).toEqual(["invalid-document"]);
      expect(result.tree?.nodes.size).toBe(1);
    }
  });

  it("checks the locale, and a patch stream reads the version it is told", () => {
    expect(validateDocument(minimal({ locale: "de-CH" }), catalog).tree?.locale).toBe("de-CH");
    expect(validateDocument(minimal({ locale: "not a locale!" }), catalog).errors[0]?.path).toBe(
      "locale",
    );
    const stream = createPatchStream(catalog, { version: "1.9" });
    const tree = stream.apply({ op: "future", id: "x" });
    expect(tree.errors.map((error) => [error.code, error.severity])).toEqual([
      ["unknown-field", "warning"],
    ]);
  });
});

describe("bindings and expressions in nodes", () => {
  const doc = (node: Record<string, unknown>, data = {}): GenDocumentInput =>
    ({
      version: 1,
      root: "page",
      nodes: [
        { id: "page", component: "Stack", children: ["n"] },
        { id: "n", ...node },
      ],
      data,
    }) as GenDocumentInput;
  const codes = (node: Record<string, unknown>) =>
    validateDocument(doc(node), catalog).errors.map((error) => `${error.code} ${error.path}`);

  it("type-checks an expression against the prop it feeds", () => {
    expect(
      codes({
        component: "Button",
        children: "Save",
        bind: { disabled: { op: "empty", args: [{ ref: "/name" }] } },
      }),
    ).toEqual([]);
    expect(
      codes({
        component: "Button",
        children: "Save",
        bind: { disabled: { op: "concat", args: ["a"] } },
      }),
    ).toEqual(["invalid-expression nodes.n.bind.disabled"]);
    expect(
      codes({
        component: "Badge",
        children: "x",
        bind: { color: { op: "if", args: [{ ref: "/ok" }, "success", "purple-ish"] } },
      }),
    ).toEqual(["invalid-expression nodes.n.bind.color"]);
    expect(codes({ component: "Heading", bind: { children: { op: "eq", args: [1, 1] } } })).toEqual(
      ["invalid-expression nodes.n.bind.children"],
    );
  });

  it("binds a state prop only to a place in data, and never puts an expression in props", () => {
    expect(
      codes({
        component: "Input",
        props: { label: "x" },
        bind: { value: { op: "concat", args: ["a"] } },
      }),
    ).toEqual(["invalid-binding nodes.n.bind.value"]);
    expect(
      codes({ component: "Input", props: { label: "x" }, bind: { value: { ref: "/a" } } }),
    ).toEqual([]);
    expect(
      codes({
        component: "Button",
        children: "x",
        props: { disabled: { op: "not", args: [true] } },
      }),
    ).toEqual(["invalid-prop nodes.n.props.disabled"]);
  });

  it("computes props at render time and falls back to the node's own when the value is refused", () => {
    const result = validateDocument(
      doc(
        {
          component: "Badge",
          props: { color: "neutral" },
          bind: {
            color: { ref: "/color" },
            children: { op: "formatNumber", args: [{ ref: "/n" }] },
          },
        },
        { color: "javascript:alert(1)", n: 1234.5 },
      ),
      catalog,
    );
    expect(toPlainText(result.tree, catalog)).toBe("1,234.5");
    expect(toPlainText(result.tree, catalog, { locale: "de" })).toBe("1.234,5");
  });

  it("computes action params where the user acts, and checks them again", () => {
    const onAction = vi.fn();
    const result = validateDocument(
      doc(
        {
          component: "Button",
          children: "Open",
          on: {
            press: {
              action: "open-project",
              params: { id: { op: "concat", args: ["p", { ref: "/n" }] } },
            },
          },
        },
        { n: 7 },
      ),
      catalog,
    );
    expect(result.errors).toEqual([]);
    const tree = result.tree as GenTree;
    const dispatcher = createActionDispatcher({ catalog, onAction });
    const node = tree.nodes.get("n");
    if (node === undefined) throw new Error("node");
    expect(dispatcher.dispatch(node, "press", tree.data).status).toBe("ran");
    expect(onAction.mock.calls[0]?.[1]).toEqual({ id: "p7" });
    expect(dispatcher.dispatch(node, "press", { n: "x; drop" }).status).toBe("rejected");
    const wrong = validateDocument(
      doc({
        component: "Button",
        children: "Open",
        on: { press: { action: "open-project", params: { id: { op: "add", args: [1, 2] } } } },
      }),
      catalog,
    );
    expect(wrong.errors.map((error) => error.code)).toEqual(["invalid-params"]);
  });

  it("drops a nested form's submit, keeping the outer one", () => {
    const result = validateDocument(
      {
        version: 1,
        root: "outer",
        nodes: [
          {
            id: "outer",
            component: "Stack",
            children: ["inner"],
            on: { submit: { action: "save-settings" } },
          },
          { id: "inner", component: "Card", on: { submit: { action: "save-settings" } } },
        ],
      },
      catalog,
    );
    expect(result.errors.map((error) => error.path)).toEqual(["nodes.inner.on.submit"]);
    expect(result.tree?.nodes.get("inner")?.on.submit).toBeUndefined();
    expect(result.tree?.nodes.get("outer")?.on.submit).toBeDefined();
  });
});

describe("canonicalize", () => {
  it("spells documents that mean the same alike, and is stable", () => {
    const a = canonicalize(documents.contactForm, catalog);
    const shuffled = {
      ...documents.contactForm,
      nodes: [...documents.contactForm.nodes]
        .reverse()
        .map((node) => Object.fromEntries(Object.entries(node).reverse())),
      version: 1,
    };
    expect(canonicalize(shuffled, catalog)).toBe(a);
    expect(canonicalize(JSON.parse(a as string), catalog)).toBe(a);
    expect(a?.startsWith('{"data":')).toBe(true);
    expect(canonicalize(documents.contactForm, catalog, { pretty: true })).toContain(
      '\n  "nodes": [',
    );
    expect(canonicalize("nope", catalog)).toBeUndefined();
  });

  it("leaves out what validation dropped and what the root does not reach", () => {
    const tree = validateDocument(
      {
        version: 1,
        root: "r",
        nodes: [
          { id: "r", component: "Stack", children: ["t"] },
          { id: "t", component: "Text", props: { onClick: "x" }, children: "Hi" },
          { id: "lost", component: "Text", children: "?" },
        ],
      },
      catalog,
    ).tree as GenTree;
    expect(toDocument(tree).nodes.map((node) => node.id)).toEqual(["r", "t"]);
    expect(canonicalize(tree, catalog)).toBe(
      '{"nodes":[{"children":["t"],"component":"Stack","id":"r"},{"children":"Hi","component":"Text","id":"t"}],"root":"r","version":"1.1"}',
    );
  });
});

describe("toPlainText", () => {
  it("reads a document as a screen reader would, in order", () => {
    expect(toPlainText(documents.contactForm, catalog)).toMatchInlineSnapshot(`
      "Contact us
      Name: —
      Email: —
      We reply within a day.
      Topic: support
      Message: —
      Send me news: off
      [Send]"
    `);
  });

  it("is empty for what cannot be read", () => {
    expect(toPlainText(null, catalog)).toBe("");
    expect(toPlainText({ version: 3, root: "x", nodes: [] }, catalog)).toBe("");
  });
});
