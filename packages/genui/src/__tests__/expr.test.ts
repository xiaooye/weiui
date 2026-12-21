import { describe, expect, it } from "vitest";
import {
  checkExpression,
  describeOps,
  EXPRESSION_OPS,
  type ExprContext,
  evaluate,
  fitsKinds,
  maskOfType,
} from "../expr";
import type { GenError, JsonObject } from "../format";
import { parseRef, type Scope } from "../refs";

const data: JsonObject = {
  user: { name: "Ada", age: 36, tags: ["math", "code"] },
  cart: [
    { id: "a", price: 2.5, qty: 2 },
    { id: "b", price: 10, qty: 1 },
  ],
  when: "2026-03-01T12:00:00Z",
  empty: "",
};

const at = (locale = "en", scope?: Scope): ExprContext => ({
  data,
  scope,
  locale,
  timeZone: "UTC",
  maxString: 2000,
});

const run = (expr: unknown, locale?: string) => evaluate(expr, at(locale));
const check = (expr: unknown, lenient = false) => {
  const errors: GenError[] = [];
  const result = checkExpression(
    expr,
    { path: "x", maxSize: 64, maxString: 2000, lenient },
    errors,
  );
  return { result, errors };
};

describe("evaluate", () => {
  it("compares, decides and combines", () => {
    expect(run({ op: "eq", args: [{ ref: "/user/name" }, "Ada"] })).toBe(true);
    expect(run({ op: "eq", args: [{ ref: "/user/tags" }, ["math", "code"]] })).toBe(true);
    expect(run({ op: "gt", args: [{ ref: "/user/age" }, 18] })).toBe(true);
    expect(run({ op: "lt", args: ["a", "b"] })).toBe(true);
    expect(run({ op: "lt", args: ["a", 1] })).toBe(false);
    expect(run({ op: "and", args: [true, { op: "not", args: [{ ref: "/empty" }] }] })).toBe(true);
    expect(run({ op: "or", args: [false, 0, ""] })).toBe(false);
    expect(run({ op: "if", args: [{ ref: "/missing" }, "yes", "no"] })).toBe("no");
    expect(run({ op: "if", args: [true, "yes"] })).toBe("yes");
    expect(run({ op: "coalesce", args: [{ ref: "/missing" }, null, "fallback"] })).toBe("fallback");
  });

  it("measures, computes and works with text", () => {
    expect(run({ op: "length", args: [{ ref: "/cart" }] })).toBe(2);
    expect(run({ op: "empty", args: [{ ref: "/empty" }] })).toBe(true);
    expect(run({ op: "contains", args: [{ ref: "/user/tags" }, "code"] })).toBe(true);
    expect(run({ op: "sum", args: [{ ref: "/cart" }, "/price"] })).toBe(12.5);
    expect(run({ op: "round", args: [{ op: "div", args: [10, 3] }, 2] })).toBe(3.33);
    expect(run({ op: "div", args: [1, 0] })).toBe(null);
    expect(run({ op: "max", args: [{ literal: [3, 9, 4] }] })).toBe(9);
    expect(run({ op: "concat", args: ["Hi ", { ref: "/user/name" }, null, "!"] })).toBe("Hi Ada!");
    expect(run({ op: "upper", args: [{ op: "slice", args: ["weiui", 0, 3] }] })).toBe("WEI");
    expect(run({ op: "join", args: [{ ref: "/user/tags" }, " + "] })).toBe("math + code");
    expect(run({ op: "at", args: [{ ref: "/cart" }, -1] })).toEqual({ id: "b", price: 10, qty: 1 });
    expect(run({ op: "number", args: ["4.5"] })).toBe(4.5);
    expect(run({ op: "number", args: ["four"] })).toBe(null);
  });

  it("formats with Intl in the document's locale", () => {
    expect(run({ op: "formatNumber", args: [1234.5] }, "en")).toBe("1,234.5");
    expect(run({ op: "formatNumber", args: [1234.5] }, "de")).toBe("1.234,5");
    expect(
      run(
        {
          op: "formatNumber",
          args: [{ op: "sum", args: [{ ref: "/cart" }, "/price"] }],
          options: { style: "currency", currency: "EUR" },
        },
        "de",
      ),
    ).toMatch(/12,50\s€/);
    expect(
      run({ op: "formatDate", args: [{ ref: "/when" }], options: { dateStyle: "medium" } }, "en"),
    ).toBe("Mar 1, 2026");
    expect(
      run({ op: "formatRelative", args: [-2], options: { unit: "day", numeric: "auto" } }, "en"),
    ).toBe("2 days ago");
    expect(run({ op: "formatList", args: [{ ref: "/user/tags" }] }, "en")).toBe("math and code");
    const plural = (n: number, locale: string) =>
      run({ op: "plural", args: [n], options: { one: "# item", other: "# items" } }, locale);
    expect(plural(1, "en")).toBe("1 item");
    expect(plural(3, "en")).toBe("3 items");
    expect(run({ op: "plural", args: [0], options: { zero: "none", other: "#" } })).toBe("none");
  });

  it("reads the item a repeat shows, by key, and its index", () => {
    const list = parseRef("/cart");
    if (list === undefined) throw new Error("ref");
    const scope: Scope = { parent: undefined, name: "line", list, key: "s:b", keyPointer: ["id"] };
    const context = at("en", scope);
    expect(evaluate({ ref: "0/price" }, context)).toBe(10);
    expect(evaluate({ ref: "$line/qty" }, context)).toBe(1);
    expect(evaluate({ ref: "0#" }, context)).toBe(1);
    expect(evaluate({ ref: "$other/qty" }, context)).toBe(null);
    expect(evaluate({ ref: "1/price" }, context)).toBe(null);
  });

  it("gives null, never throws, for anything hostile", () => {
    expect(run({ op: "constructor", args: [] })).toBe(null);
    expect(run({ op: "__proto__" })).toBe(null);
    expect(run({ ref: "/__proto__/polluted" })).toBe(null);
    expect(run({ ref: "/user/constructor" })).toBe(null);
    expect(run({ op: "formatNumber", args: [1], options: { style: "currency" } })).toBe(null);
    expect(run({ op: "formatNumber", args: [1], options: { currency: "€€€" } })).toBe(null);
    expect(run({ op: "formatDate", args: ["not a date"] })).toBe(null);
    expect(run({ op: "add", args: [1e308, 1e308] })).toBe(null);
    // Deep nesting stops at the depth bound.
    let deep: unknown = 1;
    for (let i = 0; i < 200; i++) deep = { op: "abs", args: [deep] };
    expect(run(deep)).toBe(null);
    // The step budget bounds the cost of wide data, whatever the expression's size.
    const big = Array.from({ length: 20_000 }, (_, i) => i);
    const context: ExprContext = { ...at(), data: { big } };
    expect(evaluate({ op: "sum", args: [{ ref: "/big" }] }, context)).toBe(null);
    // A result longer than the string limit is refused.
    expect(
      evaluate(
        { op: "join", args: [{ ref: "/big" }] },
        { ...at(), data: { big: big.slice(0, 5000) } },
      ),
    ).toBe(null);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe("checkExpression", () => {
  it("types an expression by what it gives", () => {
    const { result, errors } = check({ op: "gt", args: [{ ref: "/a" }, 1] });
    expect(errors).toEqual([]);
    expect(result && fitsKinds(result.type, maskOfType("boolean"))).toBe(true);
    expect(result && fitsKinds(result.type, maskOfType("string"))).toBe(false);
    const text = check({ op: "concat", args: ["a", { ref: "/b" }] }).result;
    expect(text && fitsKinds(text.type, maskOfType("number"))).toBe(false);
    const branch = check({ op: "if", args: [{ ref: "/x" }, "primary", "danger"] }).result;
    expect(branch?.type.literals).toEqual(["primary", "danger"]);
    expect(check({ ref: "0/name" }).result?.refs.map((use) => use.ref.kind)).toEqual(["relative"]);
  });

  it("refuses what cannot work, with a hint", () => {
    const cases: [unknown, string][] = [
      [{ op: "eval", args: ["alert(1)"] }, "x.op"],
      [{ op: "add", args: ["a", 1] }, "x.args.0"],
      [{ op: "not" }, "x.args"],
      [{ op: "plural", args: [1] }, "x.options"],
      [{ op: "formatNumber", args: [1], options: { style: "currency" } }, "x.options"],
      [{ op: "formatNumber", args: [1], options: { script: "x" } }, "x.options"],
      [{ ref: "/a/__proto__" }, "x.ref"],
      [{ ref: "javascript:alert(1)" }, "x.ref"],
      [{ op: "eq", args: [1, 2], extra: true }, "x"],
      [{ constructor: { prototype: 1 } }, "x.constructor"],
      [{ op: "length", args: [{ op: "length", args: [Number.NaN] }] }, "x.args.0.args.0"],
    ];
    for (const [expr, path] of cases) {
      const { result, errors } = check(expr);
      expect(result, JSON.stringify(expr)).toBeUndefined();
      expect(errors.map((error) => error.path)).toContain(path);
      for (const error of errors) expect(error.hint.length).toBeGreaterThan(0);
    }
    let wide: unknown = 1;
    for (let i = 0; i < 70; i++) wide = { op: "abs", args: [wide] };
    expect(
      check(wide)
        .errors.map((error) => error.message)
        .join(" "),
    ).toMatch(/more than 64 parts|deeper/);
  });

  it("warns, not refuses, an operator of a newer version", () => {
    const { result, errors } = check({ op: "futureOp", args: [] }, true);
    expect(result).toBeDefined();
    expect(errors.map((error) => [error.code, error.severity])).toEqual([
      ["unknown-field", "warning"],
    ]);
  });

  it("lists every operator for a model", () => {
    expect(describeOps()).toHaveLength(EXPRESSION_OPS.length);
    expect(describeOps().join("\n")).toMatch(/^plural\(1\) options \{zero/m);
  });
});
