import { describe, expect, it } from "vitest";
import { createDocument, type Issue, importJson, ROW_LIMITS } from "../document.js";
import { openEditor } from "../editor.js";
import { exportIssues } from "../export.js";
import { explain, issueCodes } from "../issues.js";
import { renderPlan } from "../plan.js";
import { apply } from "../protocol.js";

const HAN = /\p{Script=Han}/u;
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

/** The issues `commands` are refused with, from a blank document with one Switch. */
function refusals(commands: unknown[]): readonly Issue[] {
  const state = openEditor({
    ...createDocument("en", "blank"),
    nodes: [
      { id: "root", component: "Stack", children: ["s"] },
      { id: "s", component: "Switch", props: { label: "On" } },
    ],
  });
  const result = apply(state, commands);
  if (result.ok) throw new Error("Applied");
  return result.issues;
}

describe("explain", () => {
  it("lists every code an engine issue may have", () => {
    const every: Same<(typeof issueCodes)[number], Issue["code"]> = true;
    expect(every).toBe(true);
    expect(new Set(issueCodes).size).toBe(issueCodes.length);
    expect(issueCodes).toEqual(
      expect.arrayContaining([
        "invalid-prop",
        "invalid-command",
        "stale-revision",
        "not-in-runtime",
      ]),
    );
  });

  it.each(issueCodes)("says %s in Chinese, with its code and path as they are", (code) => {
    const issue: Issue = {
      code,
      path: "nodes.save.props.variant",
      message: "In English.",
      hint: "Do this.",
      severity: "error",
      nodeId: "save",
    };
    const zh = explain(issue, "zh");
    expect(zh.message).toMatch(HAN);
    expect(zh.hint).toMatch(HAN);
    expect(zh).toMatchObject({ code, path: issue.path, nodeId: "save", severity: "error" });
    // An issue that names no node reads as well.
    const bare = explain({ ...issue, path: "", nodeId: undefined }, "zh");
    expect(bare.message).toMatch(HAN);
    expect(bare.message).not.toMatch(/^[的 ]/);
  });

  it("leaves English as the engine wrote it, the same object", () => {
    const [issue] = refusals([{ type: "prop", id: "s", key: "nope", value: 1 }]);
    expect(issue).toBeDefined();
    expect(explain(issue as Issue, "en")).toBe(issue);
  });

  it("keeps the names of nodes, props and layout keys as written", () => {
    const [prop] = refusals([{ type: "prop", id: "s", key: "label", value: 3 }]);
    expect(prop?.code).toBe("invalid-prop");
    expect(explain(prop as Issue, "zh").message).toBe('节点 "s" 的属性 label 的值不合要求。');
    const [layout] = refusals([{ type: "layout", id: "s", layout: { width: "12px" } }]);
    expect(layout?.code).toBe("invalid-layout");
    expect(explain(layout as Issue, "zh").message).toBe('节点 "s" 的布局 width 不合要求。');
    // A key a layout no longer has: where it went, the container's prop, in one step.
    const [justify] = refusals([{ type: "layout", id: "root", layout: { justify: "between" } }]);
    expect(justify).toMatchObject({ code: "invalid-layout", path: "commands.0.layout.justify" });
    expect(explain(justify as Issue, "zh")).toMatchObject({
      path: "commands.0.layout.justify",
      message: expect.stringMatching(
        /^节点 "root" 的布局里不再有 justify：.*Stack 的属性 justifyContent/,
      ),
      hint: expect.stringMatching(
        /^Stack 写到 props\.justifyContent（"between" 写成 "space-between"/,
      ),
    });
    const [align] = refusals([{ type: "layout", id: "root", layout: { alignItems: "center" } }]);
    expect(explain(align as Issue, "zh").hint).toMatch(
      /^把它写到这个 Stack 或 Grid 的 props\.alignItems/,
    );
    const [key] = refusals([{ type: "prop", id: "s", key: "nope", value: 1 }]);
    expect(explain(key as Issue, "zh")).toMatchObject({
      code: "invalid-command",
      path: "commands.0.key",
      message: '节点 "s" 的组件没有这个属性。',
    });
  });

  it("says in Chinese what the engine refuses: a command, a stale base, a file, an export", () => {
    const found: Issue[] = [
      ...refusals([{ type: "nope" }]),
      ...refusals([{ type: "remove", id: "root" }]),
      ...refusals([{ type: "prop", id: "s", key: "label", value: { a: { b: 1 } } }]),
      ...refusals([{ type: "move", id: "s", at: { parent: "s", index: 0 } }]),
    ];
    const stale = apply(openEditor(createDocument()), [{ type: "undo" }], "0");
    if (!stale.ok) found.push(...stale.issues);
    try {
      importJson('{ "version": 1, "root": "a", "nodes": [] }');
    } catch (error) {
      found.push(...((error as { issues?: Issue[] }).issues ?? []));
    }
    const chart = importJson(
      JSON.stringify({
        ...createDocument("en", "blank"),
        nodes: [
          { id: "root", component: "Stack", children: ["c"] },
          {
            id: "c",
            component: "Chart",
            props: { kind: "bar", data: [{ a: 1 }], dataKeys: ["a"] },
          },
        ],
      }),
    );
    found.push(...exportIssues(renderPlan(chart), "vue"));
    expect(new Set(found.map((issue) => issue.code))).toEqual(
      new Set([
        "invalid-command",
        "invalid-prop",
        "stale-revision",
        "missing-root",
        "not-in-runtime",
      ]),
    );
    for (const issue of found) {
      const zh = explain(issue, "zh");
      expect(zh.message, issue.message).toMatch(HAN);
      expect(zh.hint, issue.hint).toMatch(HAN);
      expect(zh.path).toBe(issue.path);
    }
  });

  it("says in Chinese which row and key of a prop's rows is wrong, and the limit it is past", () => {
    const table = openEditor({
      ...createDocument("en", "blank"),
      nodes: [
        { id: "root", component: "Stack", children: ["t"] },
        {
          id: "t",
          component: "DataTable",
          props: { columns: [{ accessorKey: "name", header: "Name" }], data: [{ name: "Ada" }] },
        },
      ],
    });
    const zh = (value: unknown) => {
      const result = apply(table, [{ type: "prop", id: "t", key: "data", value }]);
      if (result.ok) throw new Error("Applied");
      const issue = result.issues[0] as Issue;
      return { ...explain(issue, "zh"), english: issue.message };
    };
    const nested = zh([{ name: { first: "Grace" } }]);
    expect(nested).toMatchObject({ code: "invalid-prop", path: "nodes.t.props.data.0.name" });
    expect(nested.message).toBe(
      '节点 "t" 的属性 data 第 1 行的 name 放了对象：一行是扁平的，每个键的值只能是文字、数字、布尔值或 null。',
    );
    expect(nested.hint).toBe("把 name 改成文字、数字、布尔值或 null。");
    expect(zh([{ name: "Ada" }, "Lin"]).message).toContain("属性 data 第 2 项是文字");
    expect(zh({ name: "Ada" }).hint).toBe("行数据要放进列表：[{ … }]。");

    const wide = Object.fromEntries(
      Array.from({ length: ROW_LIMITS.keys + 1 }, (_, index) => [`k${index}`, index]),
    );
    const keys = zh([{ name: "Ada" }, wide]);
    expect(keys.english).toBe(
      `A row has ${ROW_LIMITS.keys + 1} keys: more than ${ROW_LIMITS.keys}.`,
    );
    expect(keys.message).toBe(`节点 "t" 的属性 data 第 2 行的键超过 ${ROW_LIMITS.keys} 个。`);
    const long = zh([{ ["k".repeat(ROW_LIMITS.keyLength + 1)]: 1 }]);
    expect(long.english).toMatch(/^A key of /);
    expect(long.message).toBe(
      `节点 "t" 的属性 data 第 1 行有一个以 ${"k".repeat(40)} 开头的键名超过 ${ROW_LIMITS.keyLength} 个字符。`,
    );
    const unsafe = zh(JSON.parse('[{ "name": "Ada" }, { "constructor": 1 }]'));
    expect(unsafe.message).toContain("第 2 行用了不允许的键名 constructor");
    const row = { name: "y".repeat(1000) };
    const large = zh(Array.from({ length: Math.ceil(ROW_LIMITS.chars / 1000) + 1 }, () => row));
    expect(large.english).toMatch(/^The rows are /);
    expect(large.message).toBe(
      `节点 "t" 的属性 data 的行数据写成 JSON 超过 ${ROW_LIMITS.chars} 个字符。`,
    );
    // The catalog's own issue in a row is placed at the row too.
    const text = zh([{ name: "y".repeat(5000) }, { name: 1 }]);
    expect(text.message).toMatch(/^节点 "t" 的属性 data 第 \d 行/);
  });
});
