import type { SyntheticEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { domProps } from "../dom-props";

const event = {} as SyntheticEvent;

describe("domProps", () => {
  it("spells attributes the way React does and keeps their values", () => {
    const props = domProps({
      attributes: {
        tabindex: -1,
        "aria-expanded": false,
        disabled: false,
        inert: true,
        "data-disabled": "",
        role: null,
      },
    });
    expect(props).toEqual({
      tabIndex: -1,
      "aria-expanded": false,
      disabled: false,
      inert: true,
      "data-disabled": "",
      role: undefined,
    });
  });

  it("lets Core's attributes win and passes the rest of the consumer's props through", () => {
    const props = domProps(
      { attributes: { id: "accordion-trigger-a", "aria-expanded": true } },
      { id: "mine", "aria-expanded": false, title: "kept", className: "kept too" },
    );
    expect(props).toEqual({
      id: "accordion-trigger-a",
      "aria-expanded": true,
      title: "kept",
      className: "kept too",
    });
  });

  it("gives one event to the consumer's handler, then to Core's", () => {
    const order: string[] = [];
    const props = domProps(
      { listeners: { click: () => order.push("core") } },
      { onClick: (_event: SyntheticEvent) => order.push("own") },
    );
    props.onClick(event);
    expect(order).toEqual(["own", "core"]);
  });

  it("lets the consumer veto Core's handling by preventing the default", () => {
    const core = vi.fn();
    const props = domProps(
      { listeners: { click: core } },
      { onClick: (prevented: SyntheticEvent) => prevented.preventDefault() },
    );
    let defaultPrevented = false;
    props.onClick({
      get defaultPrevented() {
        return defaultPrevented;
      },
      preventDefault: () => {
        defaultPrevented = true;
      },
    } as SyntheticEvent);
    expect(core).not.toHaveBeenCalled();
  });

  it("leaves a handler Core has nothing to say about as it is", () => {
    const onFocus = vi.fn();
    expect(domProps({ listeners: { click: vi.fn() } }, { onFocus }).onFocus).toBe(onFocus);
  });

  it("refuses a listener it has no React prop for, rather than drop a behavior", () => {
    expect(() => domProps({ listeners: { wheelturn: vi.fn() } })).toThrow(/wheelturn/);
  });

  it("merges styles, Core's computed keys winning", () => {
    const props = domProps(
      { style: { top: 4, left: 8 } },
      { style: { top: 0, color: "red" } as Record<string, string | number> },
    );
    expect(props.style).toEqual({ top: 4, left: 8, color: "red" });
  });
});
