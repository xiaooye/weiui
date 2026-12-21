import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { createItemIndex, declaredItems, holds, textOf, useCollected } from "../items";

function Item(props: { value: string; disabled?: boolean; children?: ReactNode }) {
  return <li>{props.children}</li>;
}
function Other(props: { children?: ReactNode }) {
  return <div>{props.children}</div>;
}

describe("declaredItems", () => {
  it("lists each declared item's value, disabled state and label, at any depth, in order", () => {
    const content = (
      <>
        <Item value="a">
          Apple <b>pie</b>
        </Item>
        <Other>
          <Item value="b" disabled />
        </Other>
      </>
    );
    expect(declaredItems(content, Item)).toEqual([
      { value: "a", label: "Apple pie" },
      { value: "b", label: "b", disabled: true },
    ]);
    expect(holds(content, Item)).toBe(true);
    expect(holds(<Other>x</Other>, Item)).toBe(false);
    expect(textOf(["a", 1, <b key="b">c</b>])).toBe("a1c");
  });
});

const Items = createItemIndex("List");
function Numbered(_: { disabled?: boolean }) {
  return <li>item {Items.useIndex("Numbered")}</li>;
}

let listed: unknown;
function NumberedList({ children }: { children: ReactNode }) {
  const { nodes, items } = Items.number(children, [Numbered]);
  listed = items;
  return <ul>{nodes}</ul>;
}

function ThroughList({ children }: { children: ReactNode }) {
  const { nodes, items } = Items.number(children, [Numbered], [Other]);
  listed = items;
  return <ul>{nodes}</ul>;
}

describe("createItemIndex", () => {
  it("numbers the items inside a part it numbers through with the rest, in order", () => {
    render(
      <ThroughList>
        <Numbered />
        <Other>
          <Numbered disabled />
          <Numbered />
        </Other>
        <Numbered />
      </ThroughList>,
    );
    expect(screen.getAllByText(/^item/).map((each) => each.textContent)).toEqual([
      "item 0",
      "item 1",
      "item 2",
      "item 3",
    ]);
    expect(listed).toEqual([
      { value: "0", label: "", disabled: false },
      { value: "1", label: "", disabled: true },
      { value: "2", label: "", disabled: false },
      { value: "3", label: "", disabled: false },
    ]);
  });

  it("numbers the items among the content, arrays opened, and lists them for Core", () => {
    render(
      <NumberedList>
        <Numbered />
        <li>not an item</li>
        {[<Numbered key="last" disabled />]}
      </NumberedList>,
    );
    expect(screen.getAllByText(/^item/).map((each) => each.textContent)).toEqual([
      "item 0",
      "item 1",
    ]);
    expect(listed).toEqual([
      { value: "0", label: "", disabled: false },
      { value: "1", label: "", disabled: true },
    ]);
  });

  it("names the collector an item outside it must be inside", () => {
    expect(() => render(<Numbered />)).toThrow("<Numbered> must be rendered inside <List>");
  });
});

const into = vi.fn();
function Collecting({ children }: { children: ReactNode }) {
  useCollected(into, declaredItems(children, Item));
  return <ul>{children}</ul>;
}

describe("useCollected", () => {
  it("hands Core the items once, and again only when they change", () => {
    const view = render(
      <Collecting>
        <Item value="a">A</Item>
      </Collecting>,
    );
    view.rerender(
      <Collecting>
        <Item value="a">A</Item>
      </Collecting>,
    );
    expect(into).toHaveBeenCalledTimes(1);
    view.rerender(
      <Collecting>
        <Item value="b">B</Item>
      </Collecting>,
    );
    expect(into).toHaveBeenLastCalledWith([{ value: "b", label: "B" }]);
    expect(into).toHaveBeenCalledTimes(2);
  });
});
