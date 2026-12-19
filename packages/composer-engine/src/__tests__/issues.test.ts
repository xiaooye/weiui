import { describe, expect, it } from "vitest";
import { createDocument, type Issue, importJson } from "../document.js";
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
      new Set(["invalid-command", "stale-revision", "missing-root", "not-in-runtime"]),
    );
    for (const issue of found) {
      const zh = explain(issue, "zh");
      expect(zh.message, issue.message).toMatch(HAN);
      expect(zh.hint, issue.hint).toMatch(HAN);
      expect(zh.path).toBe(issue.path);
    }
  });
});
