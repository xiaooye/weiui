import { describe, expect, it, vi } from "vitest";
import {
  collectItems,
  enterOverlay,
  FOCUSABLE_SELECTOR,
  focusableElements,
  focusOrigin,
  formOf,
  measureElement,
  notePresses,
  openOverlays,
  overlayContainer,
  overlayContaining,
  readDirection,
  returnFocus,
  trapFocus,
  watchFormReset,
  watchOutsidePress,
} from "../index";

/** A page as far as these functions read it: a tree of nodes, focus, and listeners. */
interface FakeNode {
  name: string;
  id: string;
  parent: FakeNode | null;
  children: FakeNode[];
  attributes: Record<string, string>;
  ownerDocument: FakeDocument;
  localName: string;
  form?: FakeNode | null;
  contains(node: unknown): boolean;
  getAttribute(name: string): string | null;
  closest(selector: string): FakeNode | null;
  querySelectorAll(selector: string): FakeNode[];
  focus: ReturnType<typeof vi.fn<(options?: { preventScroll?: boolean }) => void>>;
  addEventListener: (type: string, listener: (event: unknown) => void) => void;
  removeEventListener: (type: string, listener: (event: unknown) => void) => void;
  listeners: Map<string, Set<(event: unknown) => void>>;
  getBoundingClientRect(): DOMRect;
}

interface FakeDocument {
  activeElement: FakeNode | null;
  body: FakeNode;
  defaultView: { getComputedStyle: (element: FakeNode) => { direction: string } } | null;
  listeners: Map<string, Set<(event: unknown) => void>>;
  addEventListener: (type: string, listener: (event: unknown) => void) => void;
  removeEventListener: (type: string, listener: (event: unknown) => void) => void;
  getElementById(id: string): FakeNode | null;
  dispatch(type: string, event: Record<string, unknown>): void;
}

function listenable() {
  const listeners = new Map<string, Set<(event: unknown) => void>>();
  return {
    listeners,
    addEventListener: (type: string, listener: (event: unknown) => void) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)?.add(listener);
    },
    removeEventListener: (type: string, listener: (event: unknown) => void) => {
      listeners.get(type)?.delete(listener);
    },
  };
}

/** Whether `node` matches the few selectors these functions ask about. */
function matches(node: FakeNode, selector: string): boolean {
  if (selector === FOCUSABLE_SELECTOR) return node.attributes.focusable !== undefined;
  if (selector === "[tabindex]") return node.attributes.tabindex !== undefined;
  if (selector === '[aria-modal="true"]') return node.attributes["aria-modal"] === "true";
  if (selector === "form") return node.localName === "form";
  if (selector === "[hidden], [inert]")
    return node.attributes.hidden !== undefined || node.attributes.inert !== undefined;
  const part = /data-wui-component="([^"]+)"\]\[data-part="([^"]+)"/.exec(selector);
  if (part)
    return (
      node.attributes["data-wui-component"] === part[1] && node.attributes["data-part"] === part[2]
    );
  return false;
}

function page() {
  const nodes = new Map<string, FakeNode>();
  const doc: FakeDocument = {
    activeElement: null,
    body: undefined as unknown as FakeNode,
    defaultView: {
      getComputedStyle: (element) => ({ direction: element.attributes.dir ?? "ltr" }),
    },
    ...listenable(),
    getElementById: (id) => nodes.get(id) ?? null,
    dispatch(type, event) {
      for (const listener of [...(this.listeners.get(type) ?? [])]) listener(event);
    },
  };
  const make = (
    name: string,
    parent: FakeNode | null,
    attributes: Record<string, string> = {},
    localName = "div",
  ): FakeNode => {
    const node: FakeNode = {
      name,
      id: "",
      parent,
      children: [],
      attributes,
      ownerDocument: doc,
      localName,
      getAttribute: (name) => attributes[name] ?? null,
      contains(other) {
        for (let at = other as FakeNode | null; at; at = at.parent) if (at === node) return true;
        return false;
      },
      closest(selector) {
        for (let at: FakeNode | null = node; at; at = at.parent)
          if (matches(at, selector)) return at;
        return null;
      },
      querySelectorAll(selector) {
        const found: FakeNode[] = [];
        const walk = (at: FakeNode) => {
          for (const child of at.children) {
            if (matches(child, selector)) found.push(child);
            walk(child);
          }
        };
        walk(node);
        return found;
      },
      focus: vi.fn(() => {
        doc.activeElement = node;
      }),
      ...listenable(),
      getBoundingClientRect: () =>
        ({ left: 1, top: 2, width: 30, height: 40, right: 31, bottom: 42 }) as DOMRect,
    };
    parent?.children.push(node);
    nodes.set(name, node);
    return node;
  };
  doc.body = make("body", null, {}, "body");
  return { doc, make, body: doc.body };
}

describe("focusableElements and trapFocus", () => {
  function modal() {
    const { doc, make, body } = page();
    const dialog = make("dialog", body, { "aria-modal": "true" });
    const first = make("first", dialog, { focusable: "" });
    make("text", dialog);
    const last = make("last", dialog, { focusable: "" });
    // Out of the tab order, and hidden: no stops for Tab.
    make("roving", dialog, { focusable: "", tabindex: "-1" });
    make("hidden-button", make("hidden", dialog, { hidden: "" }), { focusable: "" });
    return { doc, dialog, first, last, make };
  }
  const tab = (target: unknown, shiftKey = false) => ({
    key: "Tab",
    shiftKey,
    target,
    preventDefault: vi.fn(),
  });

  it("finds the elements Tab stops at, in order, and none without a container", () => {
    const { dialog, first, last } = modal();
    expect(focusableElements(dialog as unknown as Element)).toEqual([first, last]);
    expect(focusableElements(null)).toEqual([]);
  });

  it("wraps Tab from the last to the first, Shift+Tab from the first to the last", () => {
    const { doc, dialog, first, last } = modal();
    doc.activeElement = last;
    const forward = tab(last);
    expect(trapFocus(forward, dialog as unknown as Element)).toBe(true);
    expect(first.focus).toHaveBeenCalled();
    expect(forward.preventDefault).toHaveBeenCalled();
    const back = tab(first, true);
    expect(trapFocus(back, dialog as unknown as Element)).toBe(true);
    expect(doc.activeElement).toBe(last);
  });

  it("leaves a Tab in the middle, one already handled, and a nested modal's to the page", () => {
    const { doc, dialog, first, make } = modal();
    doc.activeElement = first;
    const middle = tab(first);
    expect(trapFocus(middle, dialog as unknown as Element)).toBe(false);
    expect(middle.preventDefault).not.toHaveBeenCalled();
    expect(trapFocus({ ...tab(first), defaultPrevented: true }, dialog as unknown as Element)).toBe(
      false,
    );
    const inner = make("inner", dialog, { "aria-modal": "true" });
    const innerButton = make("inner-button", inner, { focusable: "" });
    doc.activeElement = innerButton;
    expect(trapFocus(tab(innerButton), dialog as unknown as Element)).toBe(false);
    expect(trapFocus({ key: "a" }, dialog as unknown as Element)).toBe(false);
  });
});

describe("returnFocus", () => {
  it("gives focus back when it was in the popup or fell to the page, and not otherwise", () => {
    const { doc, make, body } = page();
    const trigger = make("trigger", body);
    const popup = make("popup", body);
    const day = make("day", popup);
    doc.activeElement = day;
    expect(returnFocus(popup as unknown as Element, trigger)).toBe(true);
    expect(trigger.focus).toHaveBeenCalledTimes(1);
    doc.activeElement = body;
    expect(returnFocus(popup as unknown as Element, trigger)).toBe(true);
    const elsewhere = make("elsewhere", body);
    doc.activeElement = elsewhere;
    expect(returnFocus(popup as unknown as Element, trigger)).toBe(false);
    expect(trigger.focus).toHaveBeenCalledTimes(2);
    expect(returnFocus(popup as unknown as Element, null)).toBe(false);
  });

  it("without `onlyWhenLost`, gives focus back wherever it is", () => {
    const { doc, make, body } = page();
    const trigger = make("trigger", body);
    const popup = make("popup", body);
    doc.activeElement = make("elsewhere", body);
    expect(returnFocus(popup as unknown as Element, trigger, false)).toBe(true);
    expect(doc.activeElement).toBe(trigger);
  });

  it("leaves focus where a press outside a popup that is not modal put it, and not after a modal's", () => {
    const { doc, make, body } = page();
    const d = doc as unknown as Document;
    const trigger = make("trigger", body);
    const popup = make("popup", body);
    const modal = make("modal", body, { "aria-modal": "true" });
    const elsewhere = make("elsewhere", body);
    const pressOutside = (content: FakeNode) => {
      const stop = watchOutsidePress(d, {
        inside: () => [content as unknown as Element],
        onPress: () => {},
      });
      doc.dispatch("pointerdown", { target: elsewhere });
      return stop;
    };
    // Closed by the press: focus is not taken back, either way.
    pressOutside(popup)();
    expect(returnFocus(popup as unknown as Element, trigger, false)).toBe(false);
    pressOutside(popup)();
    doc.activeElement = body;
    expect(returnFocus(popup as unknown as Element, trigger)).toBe(false);
    expect(trigger.focus).not.toHaveBeenCalled();
    // Only once: the next closing (Escape, the close button) gives it back.
    expect(returnFocus(popup as unknown as Element, trigger, false)).toBe(true);
    // A key after the press — the Escape that closes it — is not the press.
    const stop = pressOutside(popup);
    doc.dispatch("keydown", { target: elsewhere, key: "Escape" });
    stop();
    expect(returnFocus(popup as unknown as Element, trigger, false)).toBe(true);
    // Nor does a new opening remember a press outside the last one.
    pressOutside(popup)();
    focusOrigin(popup as unknown as Element);
    expect(returnFocus(popup as unknown as Element, trigger, false)).toBe(true);
    // A modal's press outside is on its backdrop: focus goes back.
    pressOutside(modal)();
    expect(returnFocus(modal as unknown as Element, trigger, false)).toBe(true);
  });

  it("gives focus back by what closed the popup: scrolling the page only after a key", () => {
    const { doc, make, body } = page();
    const d = doc as unknown as Document;
    const trigger = make("trigger", body);
    const popup = make("popup", body);
    const field = make("field", popup);
    const modal = make("modal", body, { "aria-modal": "true" });
    const elsewhere = make("elsewhere", body);
    const scroller = make("scroller", body);
    const inner = make("inner", popup);
    /** Opens `content` with focus in it, does `act` while it is open, closes it, gives focus back. */
    const closeAfter = (
      act: () => void,
      { content = popup, focus = field, onlyWhenLost = true } = {},
    ) => {
      trigger.focus.mockClear();
      doc.activeElement = focus;
      focusOrigin(content as unknown as Element);
      const stop = watchOutsidePress(d, {
        inside: () => [content as unknown as Element],
        onPress: () => {},
      });
      act();
      stop();
      const given = returnFocus(content as unknown as Element, trigger, onlyWhenLost);
      return { given, calls: trigger.focus.mock.calls };
    };
    const noScroll = [[{ preventScroll: true }]];
    // Escape, Enter on an item, Tab out: a key. Focus goes back as the browser moves it, scrolling
    // a trigger out of view into it, for a keyboard user to see.
    expect(closeAfter(() => doc.dispatch("keydown", { target: field, key: "Escape" }))).toEqual({
      given: true,
      calls: [[]],
    });
    // Its close button, an item, the trigger pressed: a pointer. Back, the page left where it is.
    expect(closeAfter(() => doc.dispatch("pointerdown", { target: field }))).toEqual({
      given: true,
      calls: noScroll,
    });
    // A modal's backdrop: a pointer too.
    expect(
      closeAfter(() => doc.dispatch("pointerdown", { target: elsewhere }), {
        content: modal,
        focus: modal,
      }),
    ).toEqual({ given: true, calls: noScroll });
    // A press outside, not modal: not back at all.
    expect(closeAfter(() => doc.dispatch("pointerdown", { target: elsewhere }))).toEqual({
      given: false,
      calls: [],
    });
    // A scroll of the page (or of anything the popup is not in) closed it, focus in it: back, the
    // page left where the user scrolled it — after a key that scrolled it too.
    expect(closeAfter(() => doc.dispatch("scroll", { target: doc }))).toEqual({
      given: true,
      calls: noScroll,
    });
    expect(
      closeAfter(() => {
        doc.dispatch("keydown", { target: body, key: "PageDown" });
        doc.dispatch("scroll", { target: scroller });
      }),
    ).toEqual({ given: true, calls: noScroll });
    // Focus elsewhere as it scrolled: left there, even where focus goes back wherever it is.
    expect(
      closeAfter(() => doc.dispatch("scroll", { target: doc }), {
        focus: elsewhere,
        onlyWhenLost: false,
      }),
    ).toEqual({ given: false, calls: [] });
    // A scroll inside the popup is not one outside it: a key closed it.
    expect(
      closeAfter(() => {
        doc.dispatch("keydown", { target: field, key: "Escape" });
        doc.dispatch("scroll", { target: inner });
      }),
    ).toEqual({ given: true, calls: [[]] });
    // A scroll after a press outside does not undo it.
    expect(
      closeAfter(() => {
        doc.dispatch("pointerdown", { target: elsewhere });
        doc.dispatch("scroll", { target: doc });
      }),
    ).toEqual({ given: false, calls: [] });
    // A key after a scroll: the key closed it.
    expect(
      closeAfter(() => {
        doc.dispatch("scroll", { target: doc });
        doc.dispatch("keydown", { target: field, key: "Escape" });
      }),
    ).toEqual({ given: true, calls: [[]] });
    // Nothing done while it was open (the program closed it): as before.
    expect(closeAfter(() => {})).toEqual({ given: true, calls: [[]] });
  });
});

describe("focusOrigin", () => {
  /** A page whose `querySelector` finds the control naming an ID in `aria-controls`. */
  function withControls() {
    const made = page();
    const controls: FakeNode[] = [];
    const doc = made.doc as FakeDocument & { querySelector(selector: string): FakeNode | null };
    doc.querySelector = (selector) =>
      controls.find((node) =>
        selector.includes(`aria-controls~="${node.attributes["aria-controls"]}"`),
      ) ?? null;
    return { ...made, controls };
  }

  it("is what has focus as the overlay opens", () => {
    const { doc, make, body, controls } = withControls();
    const trigger = make("trigger", body, { "aria-controls": "content" });
    controls.push(trigger);
    const other = make("other", body);
    const content = Object.assign(make("content", body), { id: "content" });
    doc.activeElement = other;
    expect(focusOrigin(content as unknown as Element)).toBe(other);
  });

  it("is the control naming the content where nothing has focus (a press Safari gave none)", () => {
    const { doc, make, body, controls } = withControls();
    const trigger = make("trigger", body, { "aria-controls": "content" });
    controls.push(trigger);
    const content = Object.assign(make("content", body), { id: "content" });
    doc.activeElement = body;
    expect(focusOrigin(content as unknown as Element)).toBe(trigger);
    doc.activeElement = null;
    expect(focusOrigin(content as unknown as Element)).toBe(trigger);
  });

  it("is nothing for content no control names, and for no content at all", () => {
    const { doc, make, body } = withControls();
    const content = Object.assign(make("content", body), { id: "content" });
    doc.activeElement = body;
    expect(focusOrigin(content as unknown as Element)).toBeNull();
    expect(focusOrigin(Object.assign(make("unnamed", body), { id: "" }) as never)).toBeNull();
    expect(focusOrigin(null)).toBeNull();
  });

  it("takes what has focus, then the control naming the content, then the button pressed", () => {
    const { doc, make, body, controls } = withControls();
    const stop = notePresses(doc as unknown as Document);
    const content = Object.assign(make("content", body), { id: "content" });
    const field = make("field", content, { focusable: "" });
    const opener = make("opener", body, { focusable: "" });
    const icon = make("icon", opener);
    const trigger = make("trigger", body, { "aria-controls": "content" });
    const origin = () => focusOrigin(content as unknown as Element);
    // A press on the opener's icon, focus left on the page (Safari): the opener.
    doc.dispatch("pointerdown", { target: icon });
    doc.activeElement = body;
    expect(origin()).toBe(opener);
    // Focus in the content is no origin: the press still decides.
    doc.activeElement = field;
    expect(origin()).toBe(opener);
    // A control naming the content comes before the press.
    controls.push(trigger);
    expect(origin()).toBe(trigger);
    // What has focus, outside the content, comes before both.
    doc.activeElement = opener;
    expect(origin()).toBe(opener);
    stop();
  });

  it("looks past focus on an ancestor of the control a press landed in: what WebKit focused", () => {
    const { doc, make, body, controls } = withControls();
    const stop = notePresses(doc as unknown as Document);
    const main = make("main", body, { tabindex: "-1" });
    const trigger = make("trigger", main, { focusable: "", "aria-controls": "content" });
    const label = make("label", trigger);
    controls.push(trigger);
    const content = Object.assign(make("content", body), { id: "content" });
    const origin = () => focusOrigin(content as unknown as Element);
    // No press yet: focus on `main`, around the control, is where the user is.
    doc.activeElement = main;
    expect(origin()).toBe(main);
    // WebKit: a press in the trigger focuses the nearest ancestor that takes focus.
    doc.dispatch("pointerdown", { target: label });
    expect(origin()).toBe(trigger);
    // Focus on the control itself (Chromium, Firefox) is the control.
    doc.activeElement = trigger;
    expect(origin()).toBe(trigger);
    stop();
  });

  it("looks past focus on an ancestor of the press, to the nearest element there that takes focus", () => {
    const { doc, make, body } = withControls();
    const stop = notePresses(doc as unknown as Document);
    const main = make("main", body, { tabindex: "-1" });
    const button = make("button", main, { focusable: "" });
    const icon = make("icon", button);
    const text = make("text", main);
    const content = Object.assign(make("content", body), { id: "content" });
    const origin = () => focusOrigin(content as unknown as Element);
    // No control names the content: a press on the button's icon, focus on `main` around it.
    doc.dispatch("pointerdown", { target: icon });
    doc.activeElement = main;
    expect(origin()).toBe(button);
    // A press on `main`'s own text finds `main` itself: no reason to look past focus.
    doc.dispatch("pointerdown", { target: text });
    expect(origin()).toBe(main);
    // A key since the press forgets it: focus is the origin again.
    doc.dispatch("pointerdown", { target: icon });
    doc.dispatch("keydown", { key: "k" });
    expect(origin()).toBe(main);
    stop();
  });

  it("takes focus apart from the control and the press, and focus around the control after a key", () => {
    const { doc, make, body, controls } = withControls();
    const stop = notePresses(doc as unknown as Document);
    const main = make("main", body, { tabindex: "-1" });
    const trigger = make("trigger", main, { focusable: "", "aria-controls": "content" });
    controls.push(trigger);
    const elsewhere = make("elsewhere", body, { focusable: "" });
    const other = make("other", main, { focusable: "" });
    const content = Object.assign(make("content", body), { id: "content" });
    const origin = () => focusOrigin(content as unknown as Element);
    // Focus on a button holding neither: where the user was (a script opened it).
    doc.dispatch("pointerdown", { target: other });
    doc.activeElement = elsewhere;
    expect(origin()).toBe(elsewhere);
    // Focus on `main`, around a press on another button: that button (a press on no control).
    doc.activeElement = main;
    expect(origin()).toBe(other);
    // A press on the control, focus on `main` around it: the control.
    doc.dispatch("pointerdown", { target: trigger });
    expect(origin()).toBe(trigger);
    // The last input a key: focus on `main` is where keyboard focus is, around the control or not.
    doc.dispatch("keydown", { key: "k" });
    expect(origin()).toBe(main);
    // Nothing focused, after a key: the control naming the content (3) still holds.
    doc.activeElement = body;
    expect(origin()).toBe(trigger);
    stop();
  });

  it("takes the press only as the last input: a key forgets it, and so does stopping", () => {
    const { doc, make, body } = withControls();
    const content = Object.assign(make("content", body), { id: "content" });
    const opener = make("opener", body, { focusable: "" });
    const item = make("item", content, { tabindex: "-1" });
    const origin = () => focusOrigin(content as unknown as Element);
    doc.activeElement = body;
    const stops = [
      notePresses(doc as unknown as Document),
      notePresses(doc as unknown as Document),
    ];
    // A click alone (a script's, an assistive technology's) is a press too.
    doc.dispatch("click", { target: opener });
    expect(origin()).toBe(opener);
    doc.dispatch("keydown", { key: "k" });
    expect(origin()).toBeNull();
    // A press in the content is no origin; one on nothing that takes focus neither.
    doc.dispatch("pointerdown", { target: item });
    expect(origin()).toBeNull();
    doc.dispatch("pointerdown", { target: make("text", body) });
    expect(origin()).toBeNull();
    // One pair of listeners for both watchers, taken off with the last.
    expect(doc.listeners.get("pointerdown")?.size).toBe(1);
    stops[0]?.();
    stops[0]?.();
    expect(doc.listeners.get("pointerdown")?.size).toBe(1);
    stops[1]?.();
    expect(doc.listeners.get("pointerdown")?.size ?? 0).toBe(0);
    expect(doc.listeners.get("keydown")?.size ?? 0).toBe(0);
    doc.dispatch("pointerdown", { target: opener });
    expect(origin()).toBeNull();
    expect(notePresses(null)()).toBeUndefined();
  });
});

describe("the stack of open overlays", () => {
  /** A date picker in a dialog in a drawer, each rendered where the page puts it. */
  function nested() {
    const { doc, make, body } = page();
    const drawer = make("drawer", body);
    const dialogTrigger = make("dialog-trigger", drawer);
    const dialog = make("dialog", body);
    const pickerTrigger = make("picker-trigger", dialog);
    const picker = make("picker", dialog);
    const d = doc as unknown as Document;
    const drawerEntry = enterOverlay(d, { content: () => drawer as unknown as Element });
    const dialogEntry = enterOverlay(d, {
      content: () => dialog as unknown as Element,
      owner: dialogTrigger as unknown as Element,
    });
    const pickerEntry = enterOverlay(d, {
      content: () => picker as unknown as Element,
      owner: pickerTrigger as unknown as Element,
    });
    return { doc, d, body, drawer, dialog, picker, drawerEntry, dialogEntry, pickerEntry };
  }

  it("knows which one each opened inside, and which is the topmost", () => {
    const { d, drawerEntry, dialogEntry, pickerEntry } = nested();
    expect(dialogEntry.parent).toBe(drawerEntry);
    expect(pickerEntry.parent).toBe(dialogEntry);
    expect(openOverlays(d)).toEqual([drawerEntry, dialogEntry, pickerEntry]);
    expect([drawerEntry, dialogEntry, pickerEntry].map((entry) => entry.isTopmost())).toEqual([
      false,
      false,
      true,
    ]);
    pickerEntry.leave();
    pickerEntry.leave();
    expect(dialogEntry.isTopmost()).toBe(true);
    dialogEntry.leave();
    expect(drawerEntry.isTopmost()).toBe(true);
    drawerEntry.leave();
    expect(openOverlays(d)).toEqual([]);
  });

  it("holds what opened inside it, and gives it to the innermost overlay holding a node", () => {
    const { d, picker, dialog, body, drawerEntry, dialogEntry, pickerEntry } = nested();
    expect(drawerEntry.contains(picker)).toBe(true);
    expect(dialogEntry.contains(picker)).toBe(true);
    expect(pickerEntry.contains(dialog)).toBe(false);
    expect(overlayContaining(d, picker)).toBe(pickerEntry);
    expect(overlayContainer(picker as unknown as Element)).toBe(picker);
    expect(overlayContainer(body as unknown as Element)).toBe(body);
    expect(overlayContainer(null)).toBeNull();
    for (const entry of [pickerEntry, dialogEntry, drawerEntry]) entry.leave();
  });

  it("reports a press outside to the topmost alone, and none inside what opened in it", () => {
    const { doc, body, dialog, picker, drawerEntry, dialogEntry, pickerEntry } = nested();
    const d = doc as unknown as Document;
    const pressed = { dialog: vi.fn(), picker: vi.fn() };
    const stopDialog = watchOutsidePress(d, {
      inside: () => [dialog as unknown as Element],
      onPress: pressed.dialog,
      overlay: dialogEntry,
    });
    const stopPicker = watchOutsidePress(d, {
      inside: () => [picker as unknown as Element],
      onPress: pressed.picker,
      overlay: pickerEntry,
    });
    // On the page: the picker, the topmost, hears it; the dialog under it does not.
    doc.dispatch("pointerdown", { target: body });
    // The mousedown of the same press is not a second one.
    doc.dispatch("mousedown", { target: body });
    expect(pressed.picker).toHaveBeenCalledTimes(1);
    expect(pressed.dialog).not.toHaveBeenCalled();
    // Once the picker has closed, a press in the dialog is no press outside it.
    stopPicker();
    pickerEntry.leave();
    doc.dispatch("pointerdown", { target: dialog });
    doc.dispatch("pointerdown", { target: body });
    doc.dispatch("mousedown", { target: body });
    expect(pressed.dialog).toHaveBeenCalledTimes(1);
    // A mousedown with no pointerdown before it is a press of its own.
    doc.dispatch("mousedown", { target: body });
    expect(pressed.dialog).toHaveBeenCalledTimes(2);
    stopDialog();
    doc.dispatch("pointerdown", { target: body });
    expect(pressed.dialog).toHaveBeenCalledTimes(2);
    dialogEntry.leave();
    drawerEntry.leave();
  });

  it("reports a press on a modal's own backdrop: its target is the content, outside its box", () => {
    const { doc, dialog, drawerEntry, dialogEntry, pickerEntry } = nested();
    pickerEntry.leave();
    const onPress = vi.fn();
    Object.assign(dialog, {
      getBoundingClientRect: () => ({
        left: 100,
        right: 300,
        top: 100,
        bottom: 200,
        width: 200,
        height: 100,
      }),
    });
    const stop = watchOutsidePress(doc as unknown as Document, {
      inside: () => [dialog as unknown as Element],
      onPress,
      overlay: dialogEntry,
    });
    // On the dialog's box: inside.
    doc.dispatch("pointerdown", { target: dialog, clientX: 150, clientY: 150 });
    expect(onPress).not.toHaveBeenCalled();
    // Beside it, on the backdrop the browser draws for it: outside.
    doc.dispatch("pointerdown", { target: dialog, clientX: 20, clientY: 400 });
    expect(onPress).toHaveBeenCalledTimes(1);
    stop();
    dialogEntry.leave();
    drawerEntry.leave();
  });

  it("keeps the browser from moving focus for a press on a modal's backdrop, that press only", () => {
    const { doc, make, body } = page();
    const d = doc as unknown as Document;
    const modal = make("modal", body, { "aria-modal": "true" });
    const popup = make("popup", body);
    const elsewhere = make("elsewhere", body);
    /** The press closes the overlay: its watch stops before the press's `mousedown` comes. */
    const press = (content: FakeNode) => {
      const stop = watchOutsidePress(d, {
        inside: () => [content as unknown as Element],
        onPress: () => {},
      });
      doc.dispatch("pointerdown", { type: "pointerdown", target: elsewhere });
      stop();
    };
    const mousedown = () => {
      const event = { type: "mousedown", target: elsewhere, preventDefault: vi.fn() };
      doc.dispatch("mousedown", event);
      return event.preventDefault;
    };
    press(modal);
    expect(mousedown()).toHaveBeenCalledTimes(1);
    doc.dispatch("mouseup", { target: elsewhere });
    // That press's only: the next one moves focus as the browser does.
    expect(mousedown()).not.toHaveBeenCalled();
    // Where no `mousedown` comes, the press's `mouseup` ends the wait.
    press(modal);
    doc.dispatch("mouseup", { target: elsewhere });
    expect(mousedown()).not.toHaveBeenCalled();
    // Not modal: the press puts focus where it lands.
    press(popup);
    expect(mousedown()).not.toHaveBeenCalled();
  });

  it("gives focus back that a press on a modal's backdrop moved to nothing, as the press ends", () => {
    const { doc, make, body } = page();
    const d = doc as unknown as Document;
    const modal = make("modal", body, { "aria-modal": "true" });
    const trigger = Object.assign(make("trigger", body), { isConnected: true });
    const backdrop = make("backdrop", body);
    const stop = watchOutsidePress(d, {
      inside: () => [modal as unknown as Element],
      onPress: () => {},
    });
    doc.dispatch("pointerdown", { type: "pointerdown", target: backdrop });
    stop();
    // Focus given back as the modal closed, then moved to nothing with no `mousedown` (WebKit,
    // where the element pressed has gone).
    doc.activeElement = body;
    doc.dispatch("focusout", { target: trigger, relatedTarget: null });
    trigger.focus.mockClear();
    doc.dispatch("mouseup", { target: body });
    expect(trigger.focus).toHaveBeenCalledWith({ preventScroll: true });
    // Once: the next press is the user's.
    trigger.focus.mockClear();
    doc.activeElement = body;
    doc.dispatch("focusout", { target: trigger, relatedTarget: null });
    doc.dispatch("mouseup", { target: body });
    expect(trigger.focus).not.toHaveBeenCalled();
  });

  it("counts a press in an overlay opened inside it as inside, wherever that is rendered", () => {
    const { doc, make, body } = page();
    const d = doc as unknown as Document;
    const dialog = make("dialog", body);
    const trigger = make("trigger", dialog);
    // Rendered at the end of the page, not in the dialog.
    const popup = make("popup", body);
    const dialogEntry = enterOverlay(d, { content: () => dialog as unknown as Element });
    const popupEntry = enterOverlay(d, {
      content: () => popup as unknown as Element,
      owner: trigger as unknown as Element,
    });
    const onPress = vi.fn();
    const stop = watchOutsidePress(d, {
      inside: () => [dialog as unknown as Element],
      onPress,
      overlay: dialogEntry,
    });
    // Not the topmost while the popup is open...
    doc.dispatch("pointerdown", { target: body });
    expect(onPress).not.toHaveBeenCalled();
    // ...and the popup, though rendered outside it, is inside it.
    expect(popupEntry.parent).toBe(dialogEntry);
    expect(dialogEntry.contains(popup)).toBe(true);
    stop();
    popupEntry.leave();
    dialogEntry.leave();
  });

  it("reports nothing while the content is not on the page", () => {
    const { doc, body } = page();
    const onPress = vi.fn();
    const stop = watchOutsidePress(doc as unknown as Document, { inside: () => [null], onPress });
    doc.dispatch("pointerdown", { target: body });
    expect(onPress).not.toHaveBeenCalled();
    stop();
  });
});

describe("forms", () => {
  it("finds the form by ID, then the control's own, then its ancestor", () => {
    const { make, body } = page();
    const named = make("named", body, {}, "form");
    const outer = make("outer", body, {}, "form");
    const control = make("control", outer);
    expect(formOf(control as unknown as Element, "named")).toBe(named);
    expect(formOf(control as unknown as Element)).toBe(outer);
    control.form = named;
    expect(formOf(control as unknown as Element)).toBe(named);
    expect(formOf(null)).toBeNull();
  });

  it("hears a reset nobody cancelled, until stopped", () => {
    const { make, body } = page();
    const form = make("form", body, {}, "form");
    const control = make("control", form);
    const onReset = vi.fn();
    const stop = watchFormReset(control as unknown as Element, onReset);
    const fire = (event: Record<string, unknown>) => {
      for (const listener of form.listeners.get("reset") ?? []) listener(event);
    };
    fire({ defaultPrevented: true });
    expect(onReset).not.toHaveBeenCalled();
    fire({ defaultPrevented: false });
    expect(onReset).toHaveBeenCalledTimes(1);
    stop();
    fire({ defaultPrevented: false });
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(watchFormReset(make("loose", body) as unknown as Element, onReset)).toBeTypeOf(
      "function",
    );
  });
});

describe("collectItems", () => {
  it("reads a listbox's options in the order of the page, leaving out what it does not know", () => {
    const { make, body } = page();
    const listbox = make("listbox", body);
    const group = make("group", listbox);
    const option = (name: string, parent: FakeNode) =>
      make(name, parent, { "data-wui-component": "select", "data-part": "item" });
    const b = option("b", group);
    const a = option("a", listbox);
    option("unknown", listbox);
    const known = new Map<unknown, { value: string; label: string }>([
      [a, { value: "a", label: "A" }],
      [b, { value: "b", label: "B" }],
    ]);
    expect(
      collectItems(listbox as unknown as Element, "select", (element) => known.get(element)),
    ).toEqual([
      { value: "b", label: "B" },
      { value: "a", label: "A" },
    ]);
    expect(collectItems(null, "select", () => undefined)).toEqual([]);
  });
});

describe("measureElement and readDirection", () => {
  it("reads an element's box and direction, and nothing from anything else", () => {
    const { make, body } = page();
    const element = make("element", body, { dir: "rtl" });
    expect(measureElement(element)).toEqual({ left: 1, top: 2, width: 30, height: 40 });
    expect(measureElement({})).toBeUndefined();
    expect(readDirection(element)).toBe("rtl");
    expect(readDirection(make("other", body))).toBe("ltr");
    expect(readDirection(null)).toBe("ltr");
  });
});

describe("overlays that open together", () => {
  it("know which is inside which when the inner one is put on the stack first", () => {
    const { doc, make, body } = page();
    const d = doc as unknown as Document;
    const dialog = make("dialog", body);
    const trigger = make("trigger", dialog);
    const popup = make("popup", body);
    const popupEntry = enterOverlay(d, {
      content: () => popup as unknown as Element,
      owner: trigger as unknown as Element,
    });
    const dialogEntry = enterOverlay(d, { content: () => dialog as unknown as Element });
    expect(popupEntry.parent).toBe(dialogEntry);
    expect(popupEntry.isTopmost()).toBe(true);
    expect(dialogEntry.isTopmost()).toBe(false);
    dialogEntry.leave();
    popupEntry.leave();
  });
});

describe("an overlay whose parent the runtime knows", () => {
  it("asks for it each time, and finds it from the page when the runtime has none", () => {
    const { doc, make, body } = page();
    const d = doc as unknown as Document;
    const outer = make("outer", body);
    // Portaled: on the page, the inner one is not in the outer one.
    const inner = make("inner", body);
    let known: ReturnType<typeof enterOverlay> | null = null;
    const innerEntry = enterOverlay(d, {
      content: () => inner as unknown as Element,
      parent: () => known,
    });
    const outerEntry = enterOverlay(d, { content: () => outer as unknown as Element });
    expect(innerEntry.parent).toBeNull();
    known = outerEntry;
    expect(innerEntry.parent).toBe(outerEntry);
    expect(innerEntry.isTopmost()).toBe(true);
    expect(outerEntry.contains(inner)).toBe(true);
    const fixed = enterOverlay(d, { content: () => null, parent: null });
    expect(fixed.parent).toBeNull();
    for (const entry of [fixed, outerEntry, innerEntry]) entry.leave();
  });
});
