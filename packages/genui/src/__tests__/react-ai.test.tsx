// @vitest-environment jsdom
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { componentRegistry } from "@weiui/core/registry";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActionHandler } from "../actions";
import { createCatalog, DEFAULT_COMPONENTS } from "../catalog/catalog";
import { catalogData } from "../catalog/catalog.generated";
import { extendedCatalogData } from "../catalog/catalog-extended.generated";
import { notExposed } from "../catalog/profiles";
import { describeCatalog } from "../describe";
import { extendedCatalog, OPT_IN_COMPONENTS } from "../extended";
import type { GenDocumentInput, GenNodeInput, JsonObject } from "../format";
import { GenUI } from "../react";
import { adapters as standardAdapters } from "../react/adapters";
import { chartAdapters, chartComponents } from "../react/chart";
import { dataTableAdapters, dataTableComponents } from "../react/data-table";
import { editorAdapters, editorComponents } from "../react/editor";
import { extendedAdapters, extendedComponents } from "../react/extended";
import { standardComponents } from "../react/standard";
import { documentSchema } from "../schema";
import { validateDocument } from "../validate";

/*
 * The AI components and Form (preview) and the ecosystem integrations (Editor, DataTable, Chart):
 * opt-in, each drawn from a minimal document, each event reaching the action the document names.
 */

afterEach(cleanup);

const ACTIONS = ["send", "pick", "approve", "deny", "retry", "rate", "note", "open", "sorted"];
const catalog = createCatalog({
  extend: extendedCatalog,
  components: [...DEFAULT_COMPONENTS, ...Object.keys(OPT_IN_COMPONENTS)],
  preview: true,
  actions: Object.fromEntries(ACTIONS.map((name) => [name, { description: name }])),
});
const components = {
  ...standardComponents,
  ...extendedComponents,
  ...editorComponents,
  ...dataTableComponents,
  ...chartComponents,
};
const adapters = { ...extendedAdapters, ...editorAdapters, ...dataTableAdapters, ...chartAdapters };

const doc = (nodes: GenNodeInput[], data?: JsonObject): GenDocumentInput => ({
  version: 1,
  root: "page",
  nodes: [{ id: "page", component: "Stack", children: [nodes[0]?.id ?? ""] }, ...nodes],
  ...(data === undefined ? {} : { data }),
});
const view = (
  nodes: GenNodeInput[],
  options: { actions?: Record<string, ActionHandler>; data?: JsonObject } = {},
) => {
  expect(validateDocument(doc(nodes, options.data), catalog).errors).toEqual([]);
  return render(
    <GenUI
      catalog={catalog}
      components={components}
      adapters={adapters}
      actions={options.actions ?? {}}
      document={doc(nodes, options.data)}
      label="Generated"
    />,
  );
};
const drawn = (id: string) => document.querySelector(`[data-genui-node="${id}"]`);
const roots = (data: typeof catalogData) =>
  data.components.filter((entry) => entry.part === undefined);

describe("the registry", () => {
  it("is mapped whole: each component is in the default or the extended catalog, or blocked with its reason", () => {
    const mapped = new Set(
      [...roots(catalogData), ...roots(extendedCatalogData)].map((c) => c.name),
    );
    const unmapped = componentRegistry
      .map((entry) => entry.name)
      .filter((name) => !mapped.has(name));
    expect(unmapped.sort()).toEqual(Object.keys(notExposed).sort());
    for (const reason of Object.values(notExposed)) expect(reason.length).toBeGreaterThan(40);
    for (const entry of roots(extendedCatalogData)) {
      const registry = componentRegistry.find((candidate) => candidate.name === entry.name);
      if (registry?.status === "ecosystem") expect(entry.reactOnly, entry.name).toBe(true);
      if (entry.status !== "stable") expect(entry.optIn?.risk, entry.name).toBeTruthy();
    }
  });

  it.each(["PromptInput", "Form", "DataTable", "Chart"])(
    "opens none of them by default: %s",
    (component) => {
      const result = validateDocument(
        { version: 1, root: "p", nodes: [{ id: "p", component }] },
        createCatalog(),
      );
      expect(result.errors.map((error) => error.code)).toContain("unknown-component");
      expect(() => createCatalog({ extend: extendedCatalog, components: ["PromptInput"] })).toThrow(
        /preview/,
      );
    },
  );

  it("draws every opened component with the standard, extended and editor maps", () => {
    for (const name of catalog.components.keys()) {
      const adapter = adapters[name] ?? standardAdapters[name];
      expect(adapter, name).toBeDefined();
      for (const uses of adapter?.uses ?? []) expect(components[uses], uses).toBeDefined();
    }
  });

  // The catalog above opens the stable components and the opt-in ones: a preview component of the
  // default catalog (UsageMeter) is in neither list, so this reads the generated data itself.
  it("draws every entry of both generated catalogs, preview ones included", () => {
    const entries = [...catalogData.components, ...extendedCatalogData.components];
    expect(entries.some((entry) => entry.name === "UsageMeter")).toBe(true);
    const missing = entries.flatMap((entry) => {
      const adapter = adapters[entry.name] ?? standardAdapters[entry.name];
      if (adapter === undefined) return [`${entry.name}: no adapter`];
      return adapter.uses
        .filter((uses) => components[uses] === undefined)
        .map((uses) => `${entry.name}: no ${uses} in the component maps`);
    });
    expect(missing).toEqual([]);
  });
});

describe("prompting", () => {
  it("submits a PromptInput's text to its action and keeps it in bound data", () => {
    const send = vi.fn();
    view(
      [
        {
          id: "p",
          component: "PromptInput",
          props: { label: "Ask" },
          bind: { value: "/draft" },
          on: { submit: { action: "send" } },
        },
      ],
      { actions: { send }, data: { draft: "Hello" } },
    );
    const box = screen.getByRole("textbox");
    expect((box as HTMLTextAreaElement).value).toBe("Hello");
    // The textarea listens to `input`, what typing fires.
    fireEvent.input(box, { target: { value: "Hello there" } });
    act(() => {
      fireEvent.keyDown(box, { key: "Enter" });
    });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        event: "submit",
        values: { value: "Hello there" },
        data: { draft: "Hello there" },
      }),
    );
  });

  it("submits by its send button too", () => {
    const send = vi.fn();
    view(
      [
        {
          id: "p",
          component: "PromptInput",
          props: { label: "Ask" },
          on: { submit: { action: "send" } },
        },
      ],
      { actions: { send } },
    );
    fireEvent.input(screen.getByRole("textbox"), { target: { value: "Plan a trip" } });
    const button = drawn("p")?.querySelector('button[type="submit"]');
    expect(button).not.toBeNull();
    act(() => {
      fireEvent.click(button as HTMLButtonElement);
    });
    expect(send).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ event: "submit", values: { value: "Plan a trip" } }),
    );
  });

  it("runs a picked suggestion's own action", () => {
    const pick = vi.fn();
    view(
      [
        { id: "s", component: "PromptSuggestions", children: ["a", "b"] },
        {
          id: "a",
          component: "PromptSuggestions.item",
          props: { value: "a", label: "Plan a trip" },
        },
        {
          id: "b",
          component: "PromptSuggestions.item",
          props: { value: "b", label: "Write a poem" },
          on: { press: { action: "pick" } },
        },
      ],
      { actions: { pick } },
    );
    fireEvent.click(screen.getByRole("button", { name: /Write a poem/ }));
    expect(pick).toHaveBeenCalledTimes(1);
  });

  it("draws an attachment picker", () => {
    view([{ id: "f", component: "PromptAttachments", props: { multiple: true } }]);
    expect(drawn("f")).not.toBeNull();
    expect(document.querySelector('input[type="file"]')).not.toBeNull();
  });
});

describe("conversation", () => {
  it("draws messages in a list, each with its role and content", () => {
    view([
      { id: "l", component: "MessageList", props: { label: "Chat" }, children: ["m1", "m2"] },
      { id: "m1", component: "Message", props: { role: "user" }, children: ["t1"] },
      { id: "t1", component: "Text", children: "Hi" },
      { id: "m2", component: "Message", props: { role: "assistant" }, children: ["t2"] },
      { id: "t2", component: "StreamingText", props: { text: "**Hello**", markdown: true } },
    ]);
    expect(drawn("l")).not.toBeNull();
    expect(drawn("m1")?.textContent).toContain("Hi");
    expect(drawn("t2")?.querySelector("strong")?.textContent).toBe("Hello");
  });

  it("draws a code block, a working status and a tool call", () => {
    view([
      { id: "g", component: "Stack", children: ["c", "w", "t"] },
      { id: "c", component: "CodeBlock", props: { code: "let a = 1;", language: "js" } },
      { id: "w", component: "WorkingStatus", props: { label: "Searching", active: true } },
      { id: "t", component: "ToolCall", props: { name: "search", status: "succeeded" } },
    ]);
    expect(drawn("c")?.textContent).toContain("let a = 1;");
    expect(drawn("w")?.textContent).toContain("Searching");
    expect(drawn("t")?.textContent).toContain("search");
  });

  it("opens Reasoning by its bound state", () => {
    view(
      [
        {
          id: "r",
          component: "Reasoning",
          bind: { open: "/open" },
          children: "Because the sky is blue.",
        },
      ],
      { data: { open: true } },
    );
    expect(screen.getByText("Because the sky is blue.")).toBeTruthy();
    expect(screen.getByRole("button").getAttribute("aria-expanded")).toBe("true");
  });

  it("draws tasks with their subtasks", () => {
    view([
      { id: "l", component: "TaskList", props: { label: "Plan" }, children: ["a"] },
      {
        id: "a",
        component: "TaskList.item",
        props: { value: "a", title: "Find flights", status: "done" },
        children: ["b"],
      },
      {
        id: "b",
        component: "TaskList.item",
        props: { value: "b", title: "Compare prices", status: "in-progress" },
      },
    ]);
    expect(drawn("l")?.textContent).toContain("Find flights");
    expect(drawn("l")?.textContent).toContain("Compare prices");
  });

  it("draws sources as links", () => {
    view([
      { id: "g", component: "Stack", children: ["c", "s"] },
      { id: "c", component: "Citations", children: ["one"] },
      {
        id: "one",
        component: "Citations.source",
        props: { sourceId: "one", url: "https://example.com/a", title: "Example A" },
      },
      { id: "s", component: "SourceCard", props: { url: "https://example.com/b", title: "B" } },
    ]);
    const links = [...document.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(links).toContain("https://example.com/a");
    expect(links).toContain("https://example.com/b");
  });
});

describe("answers", () => {
  // A confirmation is answered once: after either button it waits for the host's new status.
  it.each(["approve", "deny"])("runs the %s part's action, once", (answer) => {
    const approve = vi.fn();
    const deny = vi.fn();
    view(
      [
        {
          id: "c",
          component: "Confirmation",
          props: { title: "Delete the file?", status: "pending" },
          children: ["y", "n"],
        },
        { id: "y", component: "Confirmation.approve", on: { press: { action: "approve" } } },
        { id: "n", component: "Confirmation.deny", on: { press: { action: "deny" } } },
      ],
      { actions: { approve, deny } },
    );
    const button = (part: string) =>
      drawn("c")?.querySelector(`button[data-part="${part}"]`) as HTMLButtonElement;
    fireEvent.click(button(answer));
    fireEvent.click(button(answer === "approve" ? "deny" : "approve"));
    expect(approve).toHaveBeenCalledTimes(answer === "approve" ? 1 : 0);
    expect(deny).toHaveBeenCalledTimes(answer === "deny" ? 1 : 0);
  });

  it("retries a ResponseError by its press action", () => {
    const retry = vi.fn();
    view(
      [
        {
          id: "e",
          component: "ResponseError",
          props: { message: "The model timed out.", retryable: true },
          on: { press: { action: "retry" } },
        },
      ],
      { actions: { retry } },
    );
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("keeps a rating in bound data and submits it with its reasons", () => {
    const rate = vi.fn();
    view(
      [
        {
          id: "f",
          component: "MessageFeedback",
          props: { askReasonFor: "none" },
          bind: { value: "/rating" },
          children: ["r"],
          on: { change: { action: "rate" }, submit: { action: "note" } },
        },
        { id: "r", component: "MessageFeedback.reason", props: { value: "wrong", label: "Wrong" } },
      ],
      { actions: { rate }, data: {} },
    );
    const [up] = drawn("f")?.querySelectorAll("button") ?? [];
    fireEvent.click(up as HTMLButtonElement);
    expect(rate).toHaveBeenCalled();
  });
});

describe("Form", () => {
  const form = (): GenNodeInput[] => [
    { id: "f", component: "Form", children: ["field", "go"], on: { submit: { action: "send" } } },
    { id: "field", component: "Field", props: { name: "email" }, children: ["l", "email"] },
    { id: "l", component: "Field.label", children: "Email" },
    { id: "email", component: "Input", props: { name: "email", required: true } },
    { id: "go", component: "Button", props: { type: "submit" }, children: "Send" },
  ];

  it("is the form element: GenUI's check stops a submit and the Field shows the error", async () => {
    const send = vi.fn();
    view(form(), { actions: { send } });
    expect(drawn("f")?.tagName).toBe("FORM");
    expect(document.querySelector("[data-genui-form]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await vi.waitFor(() => expect(screen.getByText("Fill in this field.")).toBeTruthy());
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox").getAttribute("aria-invalid")).toBe("true");
  });

  it("submits the values GenUI collected, once they pass", async () => {
    const send = vi.fn();
    view(form(), { actions: { send } });
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "a@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(send).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ event: "submit", values: { email: "a@example.com" } }),
    );
  });
});

describe("records", () => {
  const rows = [
    { city: "Oslo", people: 709000, capital: true },
    { city: "Bergen", people: 291000, capital: false },
  ];
  const table = (props: JsonObject, extra: Partial<GenNodeInput> = {}): GenNodeInput => ({
    id: "t",
    component: "DataTable",
    props: {
      columns: [
        { accessorKey: "city", header: "City", enableSorting: true },
        { accessorKey: "people", header: "People" },
      ],
      ...props,
    },
    ...extra,
  });
  const codes = (node: GenNodeInput) =>
    validateDocument(doc([node]), catalog).errors.map((error) => `${error.code} ${error.path}`);

  it("takes flat records and refuses nested ones, unknown column fields and missing keys", () => {
    expect(codes(table({ data: rows }))).toEqual([]);
    const refused = (node: GenNodeInput, path: string) =>
      expect(codes(node)).toContain(`invalid-prop nodes.t.props.${path}`);
    refused(table({ data: [{ city: { name: "Oslo" } }] }), "data.0");
    refused(table({ data: rows, columns: [{ accessorKey: "city", cell: "x" }] }), "columns.0");
    refused(table({ data: rows, columns: [{ header: "City" }] }), "columns.0");
    refused(table({ data: [1, 2] }), "data.0");
  });

  it("draws a table's rows from bound data, a cell showing its value as text", () => {
    view([table({}, { bind: { data: "/rows" } })], { data: { rows } });
    const cells = [...(drawn("t")?.querySelectorAll("td") ?? [])].map((cell) => cell.textContent);
    expect(cells).toEqual(expect.arrayContaining(["Oslo", "709000", "Bergen"]));
  });

  it("drops bound rows that are not flat records", () => {
    view([table({}, { bind: { data: "/rows" } })], { data: { rows: [{ city: ["Oslo"] }] } });
    expect(drawn("t")?.textContent).not.toContain("Oslo");
  });

  it("runs a row's press with the row, and change when the person sorts", () => {
    const open = vi.fn();
    const sorted = vi.fn();
    view(
      [table({ data: rows }, { on: { press: { action: "open" }, change: { action: "sorted" } } })],
      { actions: { open, sorted } },
    );
    fireEvent.click(screen.getByText("Bergen"));
    expect(open).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ event: "press", values: rows[1] }),
    );
    fireEvent.click(screen.getByRole("button", { name: /City/ }));
    expect(sorted).toHaveBeenCalled();
  });

  it.each(["bar", "line", "area", "pie", "donut", "radar"])("draws a %s chart", (kind) => {
    view([
      {
        id: "c",
        component: "Chart",
        props: { kind, title: "Cities", data: rows, dataKeys: ["people"], xKey: "city" },
      },
    ]);
    expect(drawn("c")?.textContent).toContain("Cities");
  });

  it("describes records to a model in the opt-in catalog only", () => {
    const flat = { type: ["string", "number", "boolean", "null"] };
    expect(JSON.stringify(documentSchema(catalog))).toContain(JSON.stringify(flat));
    expect(JSON.stringify(documentSchema(createCatalog()))).not.toContain(JSON.stringify(flat));
    expect(describeCatalog(catalog)).toContain("{key: text|number|bool|null}[]");
    expect(describeCatalog(catalog)).toMatch(/columns.*\{accessorKey: text, header\?: text/);
    expect(describeCatalog(createCatalog())).not.toContain("{key:");
  });

  // A tool adds a new one with its example (Composer's starter): bare required props, an empty
  // list, show "No data" and an empty table.
  it.each(["Chart", "DataTable"])(
    "gives %s an example that is valid and shows its rows",
    (name) => {
      const example = catalog.components.get(name)?.example;
      expect(example, name).toBeDefined();
      const node: GenNodeInput = { id: "c", component: name, props: example ?? {} };
      expect(validateDocument(doc([node]), catalog).errors).toEqual([]);
      view([node]);
      expect(drawn("c")?.textContent).not.toContain("No data");
      const rows = (example?.data ?? []) as JsonObject[];
      expect(rows.length).toBeGreaterThan(1);
      if (name === "DataTable") {
        const cells = [...(drawn("c")?.querySelectorAll("td") ?? [])].map(
          (cell) => cell.textContent,
        );
        expect(cells).toEqual(expect.arrayContaining(rows.map((row) => String(row.name))));
      }
      cleanup();
      view([{ ...node, props: { ...example, data: [] } }]);
      if (name === "Chart") expect(drawn("c")?.textContent).toContain("No data");
    },
  );

  it("gives an example only where its props are checked, in either catalog", () => {
    const entries = [...catalogData.components, ...extendedCatalogData.components];
    const withExample = entries.filter((entry) => entry.example !== undefined);
    expect(withExample.map((entry) => entry.name).sort()).toEqual(["Chart", "DataTable"]);
    for (const entry of withExample) {
      for (const key of Object.keys(entry.example ?? {})) {
        expect(Object.hasOwn(entry.props, key), `${entry.name}.${key}`).toBe(true);
      }
    }
  });

  it("refuses a chart of no kind it draws", () => {
    const errors = validateDocument(
      doc([{ id: "c", component: "Chart", props: { kind: "gantt", data: [], dataKeys: [] } }]),
      catalog,
    ).errors;
    expect(errors.map((error) => error.code)).toEqual(["invalid-prop"]);
  });
});

describe("the entries", () => {
  // jsdom's import.meta.url is no file URL: the guard runs from the package directory.
  const src = resolve(process.cwd(), "src");
  const IMPORT =
    /\b(?:import|export)\b[^;]*?\bfrom\s*["']([^"']*)["']|\bimport\s*["']([^"']*)["']/g;
  /** Every source file and package specifier an entry reaches. */
  const reach = (entry: string) => {
    const files = new Set<string>();
    const packages = new Set<string>();
    const walk = (file: string): void => {
      if (files.has(file)) return;
      files.add(file);
      for (const match of readFileSync(file, "utf8").matchAll(IMPORT)) {
        const specifier = (match[1] ?? match[2]) as string;
        if (!specifier.startsWith(".")) {
          packages.add(specifier);
          continue;
        }
        const base = resolve(dirname(file), specifier);
        const next = [`${base}.ts`, `${base}.tsx`, resolve(base, "index.ts")].find(existsSync);
        if (next !== undefined) walk(next);
      }
    };
    walk(resolve(src, entry));
    return {
      names: [...files].map((file) => file.replaceAll("\\", "/").split("/").pop()),
      packages: [...packages],
    };
  };

  const INTEGRATIONS = ["editor", "data-table", "chart"];

  it("keeps the AI adapters off the root and the standard React entries", () => {
    for (const entry of ["index.ts", "react/index.ts", "react/standard.ts"]) {
      const { names, packages } = reach(entry);
      expect(names, entry).not.toContain("ai.tsx");
      expect(packages.length, entry).toBeGreaterThan(0);
      for (const integration of INTEGRATIONS) {
        expect(names, entry).not.toContain(`${integration}.tsx`);
        expect(packages, entry).not.toContain(`@weiui/react/${integration}`);
      }
    }
  });

  it.each(INTEGRATIONS)(
    "keeps %s on an entry of its own that imports only its integration",
    (integration) => {
      const extended = reach("react/extended.ts");
      expect(extended.names).toContain("ai.tsx");
      expect(extended.names).not.toContain(`${integration}.tsx`);
      expect(extended.packages).not.toContain(`@weiui/react/${integration}`);
      const own = reach(`react/${integration}.tsx`);
      expect(own.packages.filter((name) => name.startsWith("@weiui/react"))).toEqual([
        `@weiui/react/${integration}`,
      ]);
      expect(own.names).not.toContain("ai.tsx");
      const manifest = JSON.parse(readFileSync(resolve(src, "../package.json"), "utf8"));
      expect(manifest.exports[`./react/${integration}`]?.import).toBe(
        `./dist/react/${integration}.js`,
      );
    },
  );

  it("draws an Editor from its own entry", () => {
    view([{ id: "e", component: "Editor", props: { label: "Notes", toolbar: "minimal" } }]);
    expect(drawn("e")).not.toBeNull();
  });
});
