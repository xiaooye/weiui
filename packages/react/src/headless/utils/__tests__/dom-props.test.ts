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

  it("puts the consumer's props on top of Core's, as a plain spread would", () => {
    const props = domProps(
      { attributes: { id: "dialog-content", role: "dialog", "aria-modal": true } },
      { role: "alertdialog", title: "kept", className: "kept too" },
    );
    expect(props).toEqual({
      id: "dialog-content",
      role: "alertdialog",
      "aria-modal": true,
      title: "kept",
      className: "kept too",
    });
  });

  it("does not let an undefined prop remove what Core derived", () => {
    const props = domProps(
      { attributes: { id: "accordion-trigger-a" } },
      { id: undefined, title: undefined },
    );
    expect(props).toEqual({ id: "accordion-trigger-a", title: undefined });
  });

  it("knows the events the AI components listen to", () => {
    const seen: string[] = [];
    const props = domProps<Record<string, (event: SyntheticEvent) => void>>({
      listeners: {
        beforeinput: () => seen.push("beforeinput"),
        focusin: () => seen.push("focusin"),
        focusout: () => seen.push("focusout"),
      },
    });
    // React's onFocus and onBlur bubble, as focusin and focusout do.
    props.onBeforeInput?.(event);
    props.onFocus?.(event);
    props.onBlur?.(event);
    expect(seen).toEqual(["beforeinput", "focusin", "focusout"]);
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

  it("turns the CSS spelling of a style property into React's, custom properties aside", () => {
    const props = domProps<{ style?: object }>({
      style: { "inset-inline-start": "25%", "--wui-thumb": 3, insetBlockEnd: 0 },
    });
    expect(props.style).toEqual({ insetInlineStart: "25%", "--wui-thumb": 3, insetBlockEnd: 0 });
  });
});
