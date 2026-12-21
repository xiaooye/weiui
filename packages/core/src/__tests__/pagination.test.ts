import { describe, expect, it, vi } from "vitest";
import { createPaginationController, type PaginationOptions } from "../index";

const controller = (options: Partial<PaginationOptions> = {}) =>
  createPaginationController({ id: "p", totalPages: 10, ...options });

/** The run of page buttons, written as the eye reads it: numbers, and "…" for a gap. */
const run = (options: Partial<PaginationOptions>) =>
  controller(options)
    .getPageItems()
    .map((item) => (item.type === "page" ? item.page : "…"));

describe("pagination: the run of pages", () => {
  it("shows every page while there are few", () => {
    expect(run({ totalPages: 7, defaultPage: 4 })).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(run({ totalPages: 0 })).toEqual([]);
  });

  it("keeps the ends and the current page's neighbours, with a gap for each run left out", () => {
    expect(run({ totalPages: 20, defaultPage: 10 })).toEqual([1, "…", 9, 10, 11, "…", 20]);
    expect(run({ totalPages: 20, defaultPage: 2 })).toEqual([1, 2, 3, "…", 20]);
    expect(run({ totalPages: 20, defaultPage: 19 })).toEqual([1, "…", 18, 19, 20]);
    expect(run({ totalPages: 20, defaultPage: 10, siblingCount: 2 })).toEqual([
      1,
      "…",
      8,
      9,
      10,
      11,
      12,
      "…",
      20,
    ]);
  });

  it("names its gaps by side, so each keeps its identity as the page moves", () => {
    const items = controller({ totalPages: 20, defaultPage: 10 }).getPageItems();
    expect(items.filter((item) => item.type === "ellipsis")).toEqual([
      { type: "ellipsis", side: "start" },
      { type: "ellipsis", side: "end" },
    ]);
  });
});

describe("pagination: moving", () => {
  it("holds the page itself by default, and reports each move", () => {
    const onPageChange = vi.fn();
    const pagination = controller({ onPageChange });
    pagination.getItemProps(4).listeners?.click?.({});
    expect(pagination.getPage()).toBe(4);
    pagination.getNextProps().listeners?.click?.({});
    expect(pagination.getPage()).toBe(5);
    pagination.getPreviousProps().listeners?.click?.({});
    pagination.getLastProps().listeners?.click?.({});
    pagination.getFirstProps().listeners?.click?.({});
    expect(onPageChange.mock.calls).toEqual([[4], [5], [4], [10], [1]]);
  });

  it("shows the owner's page and only asks, when the owner holds it", () => {
    let held = 3;
    const onPageChange = vi.fn();
    const pagination = controller({ page: () => held, onPageChange });
    const before = pagination.getState();
    pagination.getNextProps().listeners?.click?.({});
    expect(onPageChange).toHaveBeenLastCalledWith(4);
    expect(pagination.getPage()).toBe(3);
    expect(pagination.getState()).toBe(before);
    held = 4;
    expect(pagination.getItemProps(4).attributes).toMatchObject({ "aria-current": "page" });
  });

  it("ignores a number that is no page", () => {
    const onPageChange = vi.fn();
    const pagination = controller({ onPageChange });
    for (const page of [0, 11, 2.5, Number.NaN]) pagination.goTo(page);
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("turns off the moves that lead nowhere, at either end", () => {
    const onPageChange = vi.fn();
    const first = controller({ page: () => 1, onPageChange });
    for (const props of [first.getFirstProps(), first.getPreviousProps()]) {
      expect(props.attributes).toMatchObject({ disabled: true, "data-disabled": "" });
      props.listeners?.click?.({});
    }
    expect(first.getNextProps().attributes).toMatchObject({ disabled: false });
    expect(first.getNextProps().attributes?.["data-disabled"]).toBeUndefined();

    const last = controller({ page: () => 10, onPageChange });
    for (const props of [last.getNextProps(), last.getLastProps()]) {
      expect(props.attributes).toMatchObject({ disabled: true, "data-disabled": "" });
      props.listeners?.click?.({});
    }
    expect(onPageChange).not.toHaveBeenCalled();
  });
});

describe("pagination: the jump field", () => {
  const typed = (value: string) => ({ target: { value } });
  const enter = () => ({ key: "Enter", preventDefault: vi.fn() });

  it("goes to the page typed on Enter or on leaving the field, and clears it", () => {
    const onPageChange = vi.fn();
    const pagination = controller({ onPageChange });
    const field = () => pagination.getJumpInputProps();
    field().listeners?.input?.(typed("7"));
    expect(field().attributes).toMatchObject({ value: "7" });
    const event = enter();
    field().listeners?.keydown?.(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(onPageChange).toHaveBeenLastCalledWith(7);
    expect(field().attributes).toMatchObject({ value: "" });

    field().listeners?.input?.(typed("2"));
    field().listeners?.blur?.({});
    expect(onPageChange).toHaveBeenLastCalledWith(2);
  });

  it("keeps what was typed, and moves nowhere, when it is no page", () => {
    const onPageChange = vi.fn();
    const pagination = controller({ totalPages: 5, onPageChange });
    pagination.getJumpInputProps().listeners?.input?.(typed("99"));
    pagination.getJumpInputProps().listeners?.keydown?.(enter());
    pagination.getJumpInputProps().listeners?.blur?.({});
    expect(onPageChange).not.toHaveBeenCalled();
    expect(pagination.getState().jumpValue).toBe("99");
  });

  it("leaves other keys alone, and offers only the pages there are", () => {
    const pagination = controller({ totalPages: 5 });
    const event = { key: "a", preventDefault: vi.fn() };
    pagination.getJumpInputProps().listeners?.keydown?.(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(pagination.getJumpInputProps().attributes).toMatchObject({
      type: "number",
      min: 1,
      max: 5,
      "aria-label": "Jump to page",
    });
  });
});

describe("pagination: page size and totals", () => {
  it("reports the size picked, as a number", () => {
    const onPageSizeChange = vi.fn();
    const pagination = controller({ pageSize: () => 10, onPageSizeChange });
    expect(pagination.getPageSizeSelectProps().attributes).toMatchObject({ value: 10 });
    pagination.getPageSizeSelectProps().listeners?.change?.({ target: { value: "25" } });
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
    expect(pagination.getPageSize()).toBe(10);

    const own = controller({ defaultPageSize: 10 });
    own.setPageSize(50);
    expect(own.getPageSize()).toBe(50);
  });

  it("knows which records the page shows once it knows the total and the page size", () => {
    expect(controller({ defaultPage: 2, defaultPageSize: 10 }).getShownRange()).toBeUndefined();
    expect(controller({ defaultPage: 2, pageSize: () => 10, total: 42 }).getShownRange()).toEqual([
      11, 20,
    ]);
    expect(
      controller({ defaultPage: 5, pageSize: () => 10, total: () => 42 }).getShownRange(),
    ).toEqual([41, 42]);
  });

  it("says the records shown against the total, once both are known", () => {
    expect(controller({ defaultPage: 2, defaultPageSize: 10 }).getRangeText()).toBeUndefined();
    expect(controller({ defaultPage: 2, pageSize: () => 10, total: 42 }).getRangeText()).toBe(
      "11–20 of 42",
    );
  });
});

describe("pagination: semantics", () => {
  it("marks the current page, names the moves, and hides the gaps from assistive technology", () => {
    const pagination = controller({ defaultPage: 3, size: "sm" });
    expect(pagination.getRootProps().attributes).toMatchObject({
      "data-wui-component": "pagination",
      "data-part": "root",
      "data-size": "sm",
      "aria-label": "Pagination",
    });
    expect(pagination.getItemProps(3).attributes).toMatchObject({
      "aria-current": "page",
      "data-active": "",
    });
    expect(pagination.getItemProps(1).attributes?.["aria-current"]).toBeUndefined();
    expect(pagination.getPreviousProps().attributes).toMatchObject({
      "aria-label": "Previous page",
    });
    expect(pagination.getEllipsisProps().attributes).toMatchObject({ "aria-hidden": true });
  });

  it("takes other words for its labels, and names each page in the locale", () => {
    const pagination = controller({
      strings: {
        label: "Seiten",
        next: "Weiter",
        page: (page, format) => `Seite ${format.number(page)}`,
      },
      locale: "ar-EG",
    });
    expect(pagination.getItemProps(3).attributes).toMatchObject({ "aria-label": "Seite ٣" });
    expect(pagination.getRootProps().attributes).toMatchObject({ "aria-label": "Seiten" });
    expect(pagination.getNextProps().attributes).toMatchObject({ "aria-label": "Weiter" });
    expect(pagination.getLastProps().attributes).toMatchObject({ "aria-label": "Last page" });
  });

  it("reads the size and the number of pages each time, so the owner can change them", () => {
    let size = "sm";
    let totalPages = 3;
    const pagination = controller({ size: () => size, totalPages: () => totalPages });
    size = "lg";
    totalPages = 30;
    expect(pagination.getRootProps().attributes).toMatchObject({ "data-size": "lg" });
    expect(pagination.getJumpInputProps().attributes).toMatchObject({ max: 30 });
  });
});
