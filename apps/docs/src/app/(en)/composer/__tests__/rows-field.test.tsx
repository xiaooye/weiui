import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  apply,
  type Command,
  createDocument,
  type Document,
  type Editor,
  explain,
  type Issue,
  type Language,
  openEditor,
} from "@weiui/composer-engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Inspector } from "../Inspector";

/** A blank design holding one table, made as the palette makes it (with its example rows). */
function withTable(): Editor {
  const result = apply(openEditor(createDocument("en", "blank")), [
    { type: "insert", component: "DataTable", at: { parent: "root", index: 0 }, id: "t" },
  ]);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.editor;
}

/** What the workbench's commit gives back: the engine's first reason, in the workbench's language. */
const engine =
  (doc: Document, locale: Language) =>
  (commands: readonly Command[]): Issue | undefined => {
    const result = apply(openEditor(doc), commands);
    return result.ok ? undefined : explain(result.issues[0] as Issue, locale);
  };

type Commit = (commands: readonly Command[], verb?: string) => Issue | undefined;

function inspect(commit: Commit, locale: Language = "en") {
  const { doc } = withTable();
  const node = doc.nodes.find((each) => each.id === "t");
  if (!node) throw new Error("t");
  render(
    <Inspector
      nodes={[node]}
      doc={doc}
      locale={locale}
      hidden={false}
      commit={commit}
      onStep={vi.fn()}
      onRemove={vi.fn()}
    />,
  );
  return { doc, node };
}

afterEach(() => {
  document.body.innerHTML = "";
});

const ROWS = [
  { name: "Ada", age: 36 },
  { name: "Lin", age: null },
];

describe("the inspector's rows field", () => {
  it("shows a table's rows as JSON in a labelled text box", () => {
    const { node } = inspect(vi.fn<Commit>());
    const data = screen.getByRole("textbox", { name: "data" });
    expect(JSON.parse((data as HTMLTextAreaElement).value)).toEqual(node.props?.data);
    expect(data).toHaveAccessibleDescription(/JSON: a list of objects, one per row/);
    expect(screen.getByRole("textbox", { name: "columns" })).toBeInTheDocument();
  });

  it("writes the rows as one prop command when Apply is pressed", async () => {
    const user = userEvent.setup();
    const commit = vi.fn<Commit>();
    inspect(commit);
    const data = screen.getByRole("textbox", { name: "data" });
    await user.clear(data);
    await user.click(data);
    await user.paste(JSON.stringify(ROWS));
    await user.click(screen.getByRole("button", { name: "Apply data" }));
    expect(commit).toHaveBeenCalledWith(
      [{ type: "prop", id: "t", key: "data", value: ROWS }],
      undefined,
    );
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("writes them when the box is left, and with Ctrl+Enter", async () => {
    const user = userEvent.setup();
    const commit = vi.fn<Commit>();
    inspect(commit);
    const data = screen.getByRole("textbox", { name: "data" });
    await user.clear(data);
    await user.click(data);
    await user.paste("[]");
    await user.tab();
    expect(commit).toHaveBeenLastCalledWith(
      [{ type: "prop", id: "t", key: "data", value: [] }],
      undefined,
    );
    const columns = screen.getByRole("textbox", { name: "columns" });
    await user.clear(columns);
    await user.click(columns);
    await user.paste('[{ "accessorKey": "name" }]');
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(commit).toHaveBeenLastCalledWith(
      [{ type: "prop", id: "t", key: "columns", value: [{ accessorKey: "name" }] }],
      undefined,
    );
  });

  it("says text that is no JSON is refused, and sends nothing", async () => {
    const user = userEvent.setup();
    const commit = vi.fn<Commit>();
    inspect(commit);
    const data = screen.getByRole("textbox", { name: "data" });
    await user.clear(data);
    await user.click(data);
    await user.paste("[{ name: Ada }]");
    await user.click(screen.getByRole("button", { name: "Apply data" }));
    expect(commit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("This is not JSON.");
    expect(data).toHaveAccessibleDescription(/This is not JSON\./);
    expect(data).toHaveAttribute("aria-invalid", "true");
  });

  it("shows the engine's refusal under the field, in Chinese in the Chinese workbench", async () => {
    const user = userEvent.setup();
    const { doc } = withTable();
    const commit = vi.fn<Commit>(engine(doc, "zh"));
    inspect(commit, "zh");
    const data = screen.getByRole("textbox", { name: "data" });
    await user.clear(data);
    await user.click(data);
    await user.paste('[{ "name": { "first": "Ada" } }]');
    await user.click(screen.getByRole("button", { name: "应用 data" }));
    expect(commit).toHaveBeenCalledTimes(1);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent('节点 "t" 的属性 data 第 1 行的 name 放了对象');
    expect(alert).not.toHaveAttribute("lang");
    expect(data).toHaveAccessibleDescription(/第 1 行的 name 放了对象/);
  });
});
