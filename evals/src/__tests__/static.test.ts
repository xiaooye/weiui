import { describe, expect, it } from "vitest";
import { packageName } from "../../../packages/core/src/distribution";
import { importProblem, physicalProperties, rawColors, stripComments } from "../checks/static.js";
import type { SourceFile } from "../files.js";

const file = (text: string, path = "App.tsx"): SourceFile => ({ path, abs: path, text });

describe("raw colors", () => {
  it("finds hex, rgb and hsl values", () => {
    expect(rawColors(file('const a = { color: "#ff5500" };'))).toHaveLength(1);
    expect(rawColors(file('const a = { background: "rgb(1, 2, 3)" };'))).toHaveLength(1);
    expect(rawColors(file('const a = { background: "hsl(10 20% 30%)" };'))).toHaveLength(1);
  });

  it("lets tokens, ids and comments through", () => {
    expect(rawColors(file('const a = { color: "var(--wui-color-foreground)" };'))).toEqual([]);
    expect(rawColors(file('<a href="#main">Skip</a>'))).toEqual([]);
    expect(rawColors(file("// brand #ff5500\nconst a = 1;"))).toEqual([]);
  });
});

describe("physical properties", () => {
  it("finds left and right in styles", () => {
    expect(physicalProperties(file("const s = { marginLeft: 8 };"))).toHaveLength(1);
    expect(physicalProperties(file("const s = { paddingRight: 8 };"))).toHaveLength(1);
  });

  it("accepts logical properties", () => {
    expect(
      physicalProperties(file("const s = { marginInlineStart: 8, paddingInline: 4 };")),
    ).toEqual([]);
  });
});

describe("imports", () => {
  it("accepts public entry points", () => {
    expect(importProblem("@weiui/react", "react")).toBeUndefined();
    expect(importProblem("@weiui/react/ai", "react")).toBeUndefined();
    expect(importProblem("@weiui/icons/react", "react")).toBeUndefined();
    expect(importProblem(`${packageName}/react`, "react")).toBeUndefined();
    expect(importProblem("./local", "react")).toBeUndefined();
  });

  it("rejects private paths and unknown packages", () => {
    expect(importProblem("@weiui/react/dist/index.js", "react")).toMatch(/private/);
    expect(importProblem("@weiui/react/src/Button", "react")).toMatch(/private/);
    expect(importProblem("@weiui/nope", "react")).toMatch(/no such/);
    expect(importProblem("lodash", "react")).toMatch(/not installed/);
    expect(importProblem("lodash", "react", ["lodash"])).toBeUndefined();
  });
});

describe("stripComments", () => {
  it("removes both comment kinds and keeps line numbers", () => {
    const out = stripComments("a // x\n/* y\nz */ b");
    expect(out.split("\n")).toHaveLength(3);
    expect(out).not.toMatch(/[xyz]/);
  });
});
