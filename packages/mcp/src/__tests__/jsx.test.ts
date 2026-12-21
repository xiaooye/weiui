import { describe, expect, it } from "vitest";
import { hasAncestor, readJsx } from "../jsx.js";

describe("readJsx", () => {
  it("reads nesting, attributes, spreads and lines", () => {
    const { elements } = readJsx(
      `const x = (\n  <Dialog open={a > b ? 1 : 2} title="it's">\n    <DialogContent {...rest}>Don't <b>stop</b></DialogContent>\n  </Dialog>\n);`,
    );
    expect(elements.map((e) => e.tag)).toEqual(["Dialog", "DialogContent", "b"]);
    const content = elements[1];
    expect(content?.line).toBe(3);
    expect(content?.hasSpread).toBe(true);
    expect(elements[0]?.attributes.map((a) => [a.name, a.kind])).toEqual([
      ["open", "expression"],
      ["title", "string"],
    ]);
    expect(content && hasAncestor(content, "Dialog")).toBe(true);
  });

  it("is not fooled by generics, comparisons, strings and comments", () => {
    const { elements } = readJsx(
      `const [a] = useState<Foo>(1);\nconst ok = a < b && c > d;\n// <Ghost />\nconst s = "<Ghost />";\nreturn <Real a={<Inner />} />;`,
    );
    expect(elements.map((e) => e.tag)).toEqual(["Real", "Inner"]);
  });

  it("reads elements inside expression children and arrow bodies", () => {
    const { elements } = readJsx(`<ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>`);
    expect(elements.map((e) => e.tag)).toEqual(["ul", "li"]);
    expect(elements[1]?.parent?.tag).toBe("ul");
  });
});
