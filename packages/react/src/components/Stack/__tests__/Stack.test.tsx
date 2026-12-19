import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { StackItem } from "../../StackItem";
import { Stack } from "../Stack";

/*
 * Each prop is one CSS property, written as a `data-*` attribute `@weiui/css` selects
 * (`utilities/layout.css`); what each value lays out is measured in a real browser
 * (`packages/browser-tests/tests/placement.spec.ts`).
 */
describe("Stack", () => {
  it("renders children", () => {
    render(<Stack>content</Stack>);
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("is a column that does not wrap, and writes no other prop", () => {
    const { container } = render(<Stack>content</Stack>);
    const stack = container.firstChild as HTMLElement;
    expect(stack).toHaveClass("wui-stack");
    expect(stack).toHaveAttribute("data-direction", "column");
    expect(stack).toHaveAttribute("data-wrap", "nowrap");
    for (const name of [
      "data-gap",
      "data-row-gap",
      "data-column-gap",
      "data-justify-content",
      "data-align-items",
      "data-align-content",
      "data-inline",
    ])
      expect(stack).not.toHaveAttribute(name);
    expect(stack.getAttribute("style")).toBeNull();
  });

  it("writes each prop as its data attribute, never as an inline style", () => {
    const { container } = render(
      <Stack
        direction="row-reverse"
        wrap="wrap-reverse"
        gap={0.5}
        rowGap={2}
        columnGap={3.5}
        justifyContent="space-between"
        alignItems="first baseline"
        alignContent="space-evenly"
        inline
      >
        content
      </Stack>,
    );
    const stack = container.firstChild as HTMLElement;
    expect(
      Object.fromEntries([...stack.attributes].map((each) => [each.name, each.value])),
    ).toEqual({
      class: "wui-stack",
      "data-wui-component": "stack",
      "data-part": "root",
      "data-direction": "row-reverse",
      "data-wrap": "wrap-reverse",
      "data-gap": "0.5",
      "data-row-gap": "2",
      "data-column-gap": "3.5",
      "data-justify-content": "space-between",
      "data-align-items": "first baseline",
      "data-align-content": "space-evenly",
      "data-inline": "",
    });
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Stack ref={ref}>content</Stack>);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });
});

describe("StackItem", () => {
  it("writes basis and alignSelf as data attributes, grow and shrink as its flex style", () => {
    render(
      <StackItem grow={2} shrink={0} basis="content" alignSelf="center">
        item
      </StackItem>,
    );
    const item = screen.getByText("item");
    expect(item).toHaveClass("wui-stack__item");
    expect(item).toHaveAttribute("data-basis", "content");
    expect(item).toHaveAttribute("data-align-self", "center");
    expect(item.style.flexGrow).toBe("2");
    expect(item.style.flexShrink).toBe("0");
  });

  it("writes nothing for a prop not given", () => {
    render(<StackItem>item</StackItem>);
    const item = screen.getByText("item");
    expect(item).not.toHaveAttribute("data-basis");
    expect(item).not.toHaveAttribute("data-align-self");
    expect(item.getAttribute("style")).toBeNull();
  });
});
