import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GridItem } from "../../GridItem";
import { Grid } from "../Grid";

/*
 * Each keyword and spacing step is a `data-*` attribute `@weiui/css` selects
 * (`utilities/layout.css`); a value CSS writes freely is an inline style of its one property. What
 * each value lays out is measured in a real browser (`packages/browser-tests/tests/placement.spec.ts`).
 */
describe("Grid", () => {
  it("renders children", () => {
    render(<Grid>content</Grid>);
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("is a grid that writes no prop not given", () => {
    const { container } = render(<Grid>content</Grid>);
    const grid = container.firstChild as HTMLElement;
    expect(grid).toHaveClass("wui-grid");
    expect(Object.fromEntries([...grid.attributes].map((each) => [each.name, each.value]))).toEqual(
      { class: "wui-grid", "data-wui-component": "grid", "data-part": "root" },
    );
  });

  it("writes each keyword and step as its data attribute", () => {
    const { container } = render(
      <Grid
        autoFlow="column dense"
        gap={0.5}
        rowGap={2}
        columnGap={3.5}
        justifyItems="self-end"
        alignItems="last baseline"
        justifyContent="stretch"
        alignContent="space-evenly"
        inline
      >
        content
      </Grid>,
    );
    const grid = container.firstChild as HTMLElement;
    expect(Object.fromEntries([...grid.attributes].map((each) => [each.name, each.value]))).toEqual(
      {
        class: "wui-grid",
        "data-wui-component": "grid",
        "data-part": "root",
        "data-auto-flow": "column dense",
        "data-gap": "0.5",
        "data-row-gap": "2",
        "data-column-gap": "3.5",
        "data-justify-items": "self-end",
        "data-align-items": "last baseline",
        "data-justify-content": "stretch",
        "data-align-content": "space-evenly",
        "data-inline": "",
      },
    );
  });

  it("writes a count as equal tracks long content does not widen", () => {
    const { container } = render(
      <Grid columns={3} rows={2}>
        content
      </Grid>,
    );
    const grid = container.firstChild as HTMLElement;
    expect(grid.style.gridTemplateColumns).toBe("repeat(3, minmax(0, 1fr))");
    expect(grid.style.gridTemplateRows).toBe("repeat(2, minmax(0, 1fr))");
  });

  it("writes a template as written, over a count", () => {
    const { container } = render(
      <Grid
        columns={3}
        templateColumns="repeat(auto-fill, minmax(10rem, 1fr))"
        templateRows="auto 1fr"
        templateAreas={'"head head" "nav main"'}
        autoColumns="min-content"
        autoRows="minmax(0, 1fr)"
      >
        content
      </Grid>,
    );
    const grid = container.firstChild as HTMLElement;
    expect(grid.style.gridTemplateColumns).toBe("repeat(auto-fill, minmax(10rem, 1fr))");
    expect(grid.style.gridTemplateRows).toBe("auto 1fr");
    expect(grid.style.gridTemplateAreas).toBe('"head head" "nav main"');
    expect(grid.style.gridAutoColumns).toBe("min-content");
    expect(grid.style.gridAutoRows).toBe("minmax(0, 1fr)");
  });

  it("leaves out a value that could end its declaration, in the server's style text too", () => {
    const html = renderToString(
      <Grid templateColumns="1fr; background: red" autoRows="x } body { color: red">
        content
      </Grid>,
    );
    expect(html).not.toContain("background");
    expect(html).not.toContain("color");
    expect(html).not.toContain("style=");
  });

  it("forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Grid ref={ref}>content</Grid>);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });
});

describe("GridItem", () => {
  it("writes justifySelf and alignSelf as data attributes, its placement as its grid style", () => {
    render(
      <GridItem column="1 / -1" rowSpan={2} justifySelf="center" alignSelf="end">
        item
      </GridItem>,
    );
    const item = screen.getByText("item");
    expect(item).toHaveClass("wui-grid__item");
    expect(item).toHaveAttribute("data-justify-self", "center");
    expect(item).toHaveAttribute("data-align-self", "end");
    expect(item.style.gridColumn).toBe("1 / -1");
    expect(item.style.gridRow).toBe("span 2");
  });

  it("places by column over columnSpan, and by an area's name over both", () => {
    const { rerender } = render(
      <GridItem column="2" columnSpan={3}>
        item
      </GridItem>,
    );
    const item = screen.getByText("item");
    expect(item.style.gridColumn).toBe("2");
    rerender(
      <GridItem column="2" columnSpan={3} area="main">
        item
      </GridItem>,
    );
    expect(item.style.gridColumn).toBe("main");
    expect(item.style.gridRow).toBe("main");
  });

  it("writes nothing for a prop not given", () => {
    render(<GridItem>item</GridItem>);
    const item = screen.getByText("item");
    expect(item).not.toHaveAttribute("data-justify-self");
    expect(item).not.toHaveAttribute("data-align-self");
    expect(item.getAttribute("style")).toBeNull();
  });
});
