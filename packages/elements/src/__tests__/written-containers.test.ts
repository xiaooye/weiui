/*
 * The plan elements a consumer writes that nothing marks (`w` in the runtime's `El`, read off the
 * anatomy: a breadcrumb's `<ol>`, a checkbox's and a radio's row, a citation's `<sup>`):
 * the consumer's element is that plan element. It holds what the plan puts in it and carries the
 * plan's class, and the structure is the one the element makes where the consumer writes none of
 * it — as React, Vue and Svelte render it around the same content. The element moves nothing: the
 * consumer's nodes stay the ones it wrote.
 */
import { afterEach, describe, expect, it } from "vitest";
import { anatomies } from "../../scripts/anatomy.generated";
import { type Child, family, part, printMarkup, tag } from "../../scripts/markup";
import { defineAllAi } from "../ai/index";
import { defineAll } from "../index";
import { flush, mount } from "./run";

defineAll();
defineAllAi();

afterEach(() => {
  document.body.replaceChildren();
});

/** The elements under `node`, each its tag and its `wui-` classes, as an indented outline. */
const shape = (node: Element, depth = 0): string[] =>
  Array.from(node.children).flatMap((child) => [
    `${"  ".repeat(depth)}${child.localName}${[...child.classList]
      .filter((name) => name.startsWith("wui-"))
      .sort()
      .map((name) => `.${name}`)
      .join("")}`,
    ...shape(child, depth + 1),
  ]);

const written = async (...example: Child[]) => {
  const root = mount(printMarkup(anatomies, ...example).html);
  const before = Array.from(root.querySelectorAll("*"));
  await flush();
  return { root, before };
};

describe("an unmarked element the consumer writes is the plan's", () => {
  it("Checkbox: the consumer's <div> around its input and label is the row, as the one it makes", async () => {
    const { root, before } = await written(family("Checkbox", { name: "terms" }, "Accept terms"));
    const element = root.querySelector("wui-checkbox") as HTMLElement;
    const row = element.querySelector(":scope > div") as HTMLElement;
    expect(before, "the consumer's row, not one made").toContain(row);
    expect(row.classList.contains("wui-checkbox__row"), "the row's class").toBe(true);
    expect(row.querySelector(":scope > input[name=terms] + label"), "input, label").not.toBeNull();
    const made = mount('<wui-checkbox name="terms" label="Accept terms"></wui-checkbox>');
    await flush();
    expect(shape(element)).toEqual(shape(made.querySelector("wui-checkbox") as HTMLElement));
  });

  it("RadioGroup: the consumer's <div> around an item's input and label is the item's row", async () => {
    const { root, before } = await written(
      family(
        "RadioGroup",
        { label: "Size", name: "size" },
        part("item", { value: "s" }, "Small"),
        part("item", { value: "m" }, "Medium"),
      ),
    );
    const rows = Array.from(root.querySelectorAll("input[type=radio]")).map(
      (input) => input.parentElement as HTMLElement,
    );
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(before).toContain(row);
      expect(row.localName).toBe("div");
      expect([...row.classList].some((name) => name.startsWith("wui-radio"))).toBe(true);
      expect(row.querySelector(":scope > label")).not.toBeNull();
    }
  });

  it("Breadcrumb: the consumer's <ol> is the list, its items in it", async () => {
    const { root, before } = await written(
      family(
        "Breadcrumb",
        {},
        part("item", {}, tag("a", { href: "/" }, "Home")),
        part("item", { active: true }, "Now"),
      ),
    );
    const list = root.querySelector("wui-breadcrumb > ol") as HTMLElement;
    expect(before).toContain(list);
    expect(list.classList.contains("wui-breadcrumb__list")).toBe(true);
    expect(list.querySelectorAll(":scope > li.wui-breadcrumb__item")).toHaveLength(2);
    expect(root.querySelectorAll("ol")).toHaveLength(1);
  });
});
