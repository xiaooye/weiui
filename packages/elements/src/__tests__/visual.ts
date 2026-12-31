/*
 * The tests of one visual element beyond its upgrade (`run.ts`), as its own test file runs them
 * (`families/*.test.ts`, written by the generator): what it writes for each of its attributes,
 * worked out from its plan by the generator a second way (`scripts/visual.ts`, `worked`), is what
 * the running element writes; a value that changes takes the old one's classes off; its
 * properties are its attributes; the consumer's own classes and attributes stay; and it makes no
 * node.
 */
import { afterEach, describe, expect, it } from "vitest";
import { TAGS } from "./run";

interface Written {
  readonly classes: readonly string[];
  readonly attributes: Readonly<Record<string, string>>;
  readonly style: Readonly<Record<string, string>>;
}

interface Case {
  readonly attributes: Readonly<Record<string, string>>;
  readonly written: Written;
}

export interface VisualExpectations {
  /** Each prop: its attribute, and its value while the attribute is absent. */
  readonly props: Readonly<Record<string, readonly [attribute: string, absent: unknown]>>;
  /**
   * Where the root is an element the consumer writes inside: the tag the cases are written with,
   * and what each tag it may have carries with no attribute.
   */
  readonly root?: { readonly tag: string; readonly byTag: Readonly<Record<string, Written>> };
  readonly cases: readonly Case[];
  readonly parts: Readonly<
    Record<string, { readonly tag: string; readonly cases: readonly Case[] }>
  >;
}

/** Every class and style the cases can write: what a case does not expect must not be there. */
const everything = (cases: readonly Case[], more: readonly Written[] = []) => ({
  classes: new Set([...cases.map((each) => each.written), ...more].flatMap((each) => each.classes)),
  style: new Set(
    [...cases.map((each) => each.written), ...more].flatMap((each) => Object.keys(each.style)),
  ),
});

function carries(node: HTMLElement, written: Written, all: ReturnType<typeof everything>): void {
  for (const name of all.classes)
    expect([name, node.classList.contains(name)]).toEqual([name, written.classes.includes(name)]);
  for (const [name, value] of Object.entries(written.attributes))
    expect([name, node.getAttribute(name)]).toEqual([name, value]);
  for (const name of all.style)
    expect([name, node.style.getPropertyValue(name)]).toEqual([name, written.style[name] ?? ""]);
}

const settled = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export function visualTests(
  element: string,
  define: () => void,
  expected: VisualExpectations,
): void {
  const tag = TAGS[element];
  if (tag === undefined) throw new Error(`${element} is no element Elements ships`);
  const all = everything(expected.cases, Object.values(expected.root?.byTag ?? {}));
  /** The element, and the node its root is: itself, or the one written inside it. */
  const make = (attributes: Readonly<Record<string, string>> = {}, inner = expected.root?.tag) => {
    const host = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) host.setAttribute(name, value);
    const root = inner === undefined ? host : host.appendChild(document.createElement(inner));
    return [host, root] as const;
  };

  describe(`visual: ${tag}`, () => {
    afterEach(() => document.body.replaceChildren());

    for (const each of expected.cases)
      it(`writes its plan's classes, attributes and style: ${JSON.stringify(each.attributes)}`, () => {
        const [host, root] = make(each.attributes);
        root.classList.add("mine");
        root.style.setProperty("color", "red");
        document.body.append(host);
        carries(root, each.written, all);
        expect(root.classList.contains("mine")).toBe(true);
        expect(root.style.getPropertyValue("color")).toBe("red");
        // No node made: what it holds is what was written.
        expect(host.querySelectorAll("*").length).toBe(root === host ? 0 : 1);
      });

    for (const [inner, written] of Object.entries(expected.root?.byTag ?? {}))
      it(`with no attribute, its root's tag says what it is: <${inner}>`, () => {
        const [host, root] = make({}, inner);
        document.body.append(host);
        carries(root, written, all);
      });

    if (expected.root !== undefined)
      it("a root that comes later, as a parser brings it, is written", async () => {
        const host = document.createElement(tag);
        document.body.append(host);
        const root = host.appendChild(document.createElement(expected.root?.tag as string));
        await settled();
        carries(root, (expected.cases[0] as Case).written, all);
      });

    it("an attribute that changes takes off what the old value wrote, and nothing of the consumer's", () => {
      const [host, root] = make();
      root.className = "mine";
      root.setAttribute("data-mine", "kept");
      document.body.append(host);
      for (const each of [...expected.cases, ...[...expected.cases].reverse()]) {
        for (const name of Array.from(host.attributes, (attribute) => attribute.name))
          if (Object.values(expected.props).some(([attribute]) => attribute === name))
            host.removeAttribute(name);
        for (const [name, value] of Object.entries(each.attributes)) host.setAttribute(name, value);
        carries(root, each.written, all);
        expect(root.classList.contains("mine")).toBe(true);
        expect(root.getAttribute("data-mine")).toBe("kept");
      }
    });

    it("each prop is a property: its attribute's value, its default while absent, and it writes the attribute", () => {
      const [host, root] = make({}) as unknown as [
        HTMLElement & Record<string, unknown>,
        HTMLElement,
      ];
      document.body.append(host);
      for (const [name, [attribute, absent]] of Object.entries(expected.props)) {
        expect([name, host[name] ?? null]).toEqual([name, absent]);
        const given = expected.cases.find(
          (each) => attribute in each.attributes && each.attributes[attribute] !== "false",
        );
        if (given === undefined) continue;
        const raw = given.attributes[attribute] as string;
        // An object is JSON in the attribute, and itself as the property.
        host[name] = raw === "" ? true : raw.startsWith("{") ? JSON.parse(raw) : raw;
        expect(host.getAttribute(attribute)).toBe(raw);
        carries(root, given.written, all);
        host[name] = undefined;
        if (absent !== true) expect(host.hasAttribute(attribute)).toBe(false);
        host.removeAttribute(attribute);
      }
    });

    if (Object.keys(expected.parts).length > 0) {
      const partsOf = (host: Element) =>
        Object.entries(expected.parts).map(([marker, part]) => {
          const node = document.createElement(part.tag);
          node.setAttribute("data-part", marker);
          node.className = "mine";
          host.append(node);
          return [node, part] as const;
        });
      const first = (part: { readonly cases: readonly Case[] }) => (part.cases[0] as Case).written;

      it("writes each part's classes on the consumer's node marked as it, beside its own", () => {
        const [host] = make();
        const parts = partsOf(host);
        document.body.append(host);
        for (const [node, part] of parts) {
          carries(node, first(part), everything(part.cases));
          expect(node.classList.contains("mine")).toBe(true);
        }
      });

      it("a part's own props are its `data-*`, read again as they change", async () => {
        const [host] = make();
        const parts = partsOf(host);
        document.body.append(host);
        for (const [node, part] of parts)
          for (const each of [...part.cases, ...[...part.cases].reverse()]) {
            for (const name of Array.from(node.attributes, (attribute) => attribute.name))
              if (part.cases.some((other) => name in other.attributes)) node.removeAttribute(name);
            for (const [name, value] of Object.entries(each.attributes))
              node.setAttribute(name, value);
            await settled();
            carries(node, each.written, everything(part.cases));
          }
      });

      it("a part that comes later is written too, and one of an element inside it is left alone", async () => {
        const [host] = make();
        document.body.append(host);
        const parts = partsOf(host);
        // Another element of its kind inside it: its parts are its own.
        const [inner] = make();
        host.append(inner);
        const theirs = partsOf(inner);
        // A node marked as a part under an element that is none of ours: not this one's.
        const other = document.createElement("wui-visual-test-other");
        const [marker] = Object.keys(expected.parts) as [string];
        other.innerHTML = `<div data-part="${marker}"></div>`;
        host.append(other);
        await settled();
        for (const [node, part] of [...parts, ...theirs])
          carries(node, first(part), everything(part.cases));
        expect((other.firstElementChild as Element).className).toBe("");
      });
    }

    it("registering twice is safe, and a disconnected element can come back", () => {
      const last = expected.cases.at(-1) as Case;
      const [host, root] = make(last.attributes);
      document.body.append(host);
      host.remove();
      document.body.append(host);
      carries(root, last.written, all);
      expect(() => {
        define();
        define();
      }).not.toThrow();
      expect(customElements.get(tag)).toBe(host.constructor);
    });
  });
}
