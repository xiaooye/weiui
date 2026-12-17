/*
 * The driver the scenarios run against. A runtime supplies a `RuntimeAdapter` — how to mount a
 * named fixture, and how to let its renderer settle after a user action — and `createDomDriver`
 * does the rest with plain DOM events, the same for every runtime: keys, clicks, hover, and the
 * queries a screen reader user or an accessibility-tree agent has.
 *
 * Events are dispatched the way a browser does for a real user, including the default actions a
 * test DOM such as jsdom leaves out: Tab moves focus, Enter and Space activate buttons, Space
 * toggles a checkbox, a press focuses what it lands on, typed text goes into a field.
 */

import {
  activeDescendantOf,
  allByRole,
  describe,
  isFocusable,
  isInaccessible,
  type RoleQuery,
  tabbables,
} from "./a11y";

/** What a runtime gives the driver. */
export interface RuntimeAdapter {
  /** The runtime's name, for messages: `react`, `vue`, `svelte`, `elements`. */
  readonly name: string;
  /**
   * Renders the fixture called `fixture` (see `fixtureContracts`) into `container`, which is
   * already in the document. Returns what unmounts it. Throws for a fixture it does not have.
   */
  mount(fixture: string, container: HTMLElement): Promise<() => void | Promise<void>>;
  /**
   * Runs `action` — a burst of DOM events — and resolves once the runtime has rendered what they
   * caused and run its effects (React: inside `act`; Vue: then `nextTick`; Elements: then a
   * microtask).
   */
  settle(action: () => void | Promise<void>): Promise<void>;
}

export interface KeyOptions {
  shift?: boolean;
  alt?: boolean;
  ctrl?: boolean;
  meta?: boolean;
}

/** What a scenario can do and see. Everything is found by role and name; nothing by markup. */
export interface Driver {
  readonly runtime: string;
  /** Mounts a fixture by name; any earlier one is unmounted first. */
  mount(fixture: string): Promise<void>;
  /** Presses a key (a `KeyboardEvent.key`: `"Enter"`, `" "`, `"ArrowDown"`, `"a"`) on the focused element. */
  press(key: string, options?: KeyOptions): Promise<void>;
  /** Presses `Tab` (or `Shift+Tab`) `times` times. */
  tab(options?: { shift?: boolean; times?: number }): Promise<void>;
  /** Types `text` into the focused element, one key at a time. */
  type(text: string): Promise<void>;
  /** A primary-button press and release on `target`. */
  click(target: Element): Promise<void>;
  /** Moves the pointer onto `target`. */
  hover(target: Element): Promise<void>;
  /** Moves the pointer off whatever it is on, onto the page body. */
  unhover(): Promise<void>;
  /** Waits for the next animation frame, and for the runtime to render what happened in it. */
  frame(): Promise<void>;
  /** The one element with `role` (and `name`) in the accessibility tree; throws for none or several. */
  getByRole(role: string, query?: RoleQuery): Element;
  /** The element with `role` (and `name`) in the accessibility tree, or `null`. Throws for several. */
  queryByRole(role: string, query?: RoleQuery): Element | null;
  /** Every element with `role` (and `name`) in the accessibility tree, in page order. */
  getAllByRole(role: string, query?: RoleQuery): Element[];
  /** The element that has focus, or `null` when focus is on the page itself. */
  focused(): Element | null;
  /**
   * What has the user's attention: the focused element, or the element its
   * `aria-activedescendant` points at (a highlighted option or menu item).
   */
  active(): Element | null;
  /** Unmounts whatever is mounted. */
  cleanup(): Promise<void>;
}

type EventInit = MouseEventInit & KeyboardEventInit & { pointerType?: string; isPrimary?: boolean };
/** Any event constructor: `MouseEvent`, `KeyboardEvent`… */
type EventKind = new (type: string, init?: EventInit) => Event;

/** A driver for `adapter`, on the current document. */
export function createDomDriver(adapter: RuntimeAdapter): Driver {
  const document = globalThis.document;
  const view = (document.defaultView ?? globalThis) as Window & typeof globalThis;
  let container: HTMLElement | undefined;
  let unmount: (() => void | Promise<void>) | undefined;
  let hovered: Element | undefined;

  const fire = (target: EventTarget, type: string, Kind: EventKind, init: EventInit = {}) =>
    target.dispatchEvent(
      new Kind(type, { bubbles: true, cancelable: true, composed: true, ...init }),
    );
  const pointer: EventKind =
    typeof view.PointerEvent === "function" ? view.PointerEvent : view.MouseEvent;

  const focusedElement = () => {
    const active = document.activeElement;
    return active === null || active === document.body ? null : active;
  };
  const focusOn = (element: Element | null) => {
    if (element === null) (document.activeElement as HTMLElement | null)?.blur?.();
    else (element as HTMLElement).focus();
  };

  const isButtonLike = (element: Element) =>
    element.localName === "button" ||
    (element.localName === "input" &&
      ["button", "submit", "reset", "image"].includes((element as HTMLInputElement).type)) ||
    element.localName === "summary";
  const isCheckable = (element: Element) =>
    element.localName === "input" &&
    ["checkbox", "radio"].includes((element as HTMLInputElement).type);
  const isTextField = (element: Element): element is HTMLInputElement | HTMLTextAreaElement =>
    element.localName === "textarea" ||
    (element.localName === "input" &&
      !isButtonLike(element) &&
      !isCheckable(element) &&
      !["range", "color", "file", "hidden"].includes((element as HTMLInputElement).type));
  const disabled = (element: Element) => (element as HTMLButtonElement).disabled === true;

  /** The click a browser dispatches as a button's or a link's activation. */
  const activate = (element: Element) => {
    if (disabled(element)) return;
    fire(element, "click", view.MouseEvent, { detail: 0, button: 0 });
  };

  /** Writes a field's value through the element's own setter, so every framework sees it change. */
  const setValue = (field: HTMLInputElement | HTMLTextAreaElement, value: string) => {
    const prototype = Object.getPrototypeOf(field) as object;
    const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
    if (setter) setter.call(field, value);
    else field.value = value;
    field.setSelectionRange?.(value.length, value.length);
  };

  const moveFocusByTab = (backward: boolean) => {
    const order = tabbables(document.body);
    if (order.length === 0) return;
    const current = document.activeElement;
    let index = current === null ? -1 : order.indexOf(current as HTMLElement);
    if (index < 0 && current !== null && current !== document.body) {
      // Focus is on something outside the tab order (an item, a list): continue from where it is.
      const after = order.findIndex(
        (element) =>
          (current.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      );
      index = after < 0 ? order.length : after;
      if (!backward) index -= 1;
    }
    const next = backward
      ? order[(index <= 0 ? order.length : index) - 1]
      : order[(index + 1) % order.length];
    next?.focus();
  };

  const keyEvent = (key: string, options: KeyOptions): EventInit => ({
    key,
    code:
      key.length === 1
        ? /[a-z]/i.test(key)
          ? `Key${key.toUpperCase()}`
          : key === " "
            ? "Space"
            : ""
        : key,
    shiftKey: options.shift ?? false,
    altKey: options.alt ?? false,
    ctrlKey: options.ctrl ?? false,
    metaKey: options.meta ?? false,
  });

  /** One step of a user action: its events, then whatever the runtime does about them. */
  const step = (action: () => void) => adapter.settle(action);
  const focusedOrBody = () => document.activeElement ?? document.body;

  /** What the browser does when a key's keydown was not prevented. */
  const keyDefault = (key: string, options: KeyOptions, target: Element, now: Element) => {
    const shortcut = options.ctrl || options.meta || options.alt;
    if (key === "Tab") moveFocusByTab(options.shift ?? false);
    else if (key === "Enter" && now === target && !shortcut) {
      if (isButtonLike(now) || (now.localName === "a" && now.hasAttribute("href"))) activate(now);
    } else if (key.length === 1 && !shortcut && isTextField(now) && !now.readOnly) {
      setValue(now, now.value + key);
      fire(now, "input", view.InputEvent, { data: key, inputType: "insertText" } as EventInit);
    } else if (key === "Backspace" && isTextField(now) && !now.readOnly) {
      setValue(now, now.value.slice(0, -1));
      fire(now, "input", view.InputEvent, { inputType: "deleteContentBackward" } as EventInit);
    }
  };

  /*
   * A key, in the order a browser handles it: the keydown, and all its listeners set off (a
   * framework renders and runs its effects in the microtasks that follow the event); then the
   * key's default action — where focus is by then; then its release, and Space's activation.
   */
  const pressKey = async (key: string, options: KeyOptions) => {
    const init = keyEvent(key, options);
    let target: Element = document.body;
    let proceed = true;
    await step(() => {
      target = focusedOrBody();
      proceed = fire(target, "keydown", view.KeyboardEvent, init);
    });
    let now: Element = document.body;
    let released = true;
    await step(() => {
      if (proceed) keyDefault(key, options, target, focusedOrBody());
      now = focusedOrBody();
      released = fire(now, "keyup", view.KeyboardEvent, init);
    });
    // Space activates on release, when neither its press nor its release was handled.
    if (key === " " && proceed && released && now === target && !disabled(now))
      if (isButtonLike(now) || isCheckable(now)) await step(() => activate(now));
  };

  /*
   * A primary-button press and release, in the order a browser handles it: the press; then the
   * focus it moves, once its listeners and what they set off have run; then the release and the
   * click. A disabled control hears the pointer but neither the mouse nor the click.
   */
  const pressPointer = async (target: Element) => {
    const init: EventInit = {
      button: 0,
      buttons: 1,
      detail: 1,
      pointerType: "mouse",
      isPrimary: true,
    };
    const inert = disabled(target);
    let proceed = false;
    await step(() => {
      if (hovered !== target) hoverNow(target);
      fire(target, "pointerdown", pointer, init);
      proceed = !inert && fire(target, "mousedown", view.MouseEvent, init);
    });
    if (proceed)
      await step(() => {
        // A press focuses the nearest focusable element it lands in, or leaves focus on the page.
        let focusable: Element | null = target;
        while (focusable !== null && !isFocusable(focusable)) focusable = focusable.parentElement;
        if (focusable !== document.activeElement) focusOn(focusable);
      });
    await step(() => {
      fire(target, "pointerup", pointer, { ...init, buttons: 0 });
      if (inert) return;
      fire(target, "mouseup", view.MouseEvent, { ...init, buttons: 0 });
      fire(target, "click", view.MouseEvent, { ...init, buttons: 0 });
    });
  };

  const leaveNow = (to: Element) => {
    const from = hovered;
    if (from === undefined || from === to) return;
    const init: EventInit = { relatedTarget: to, pointerType: "mouse", isPrimary: true };
    fire(from, "pointerout", pointer, init);
    fire(from, "mouseout", view.MouseEvent, init);
    for (
      let node: Element | null = from;
      node !== null && !node.contains(to);
      node = node.parentElement
    ) {
      fire(node, "pointerleave", pointer, { ...init, bubbles: false, cancelable: false });
      fire(node, "mouseleave", view.MouseEvent, { ...init, bubbles: false, cancelable: false });
    }
  };

  const hoverNow = (target: Element) => {
    const from = hovered;
    if (from === target) return;
    leaveNow(target);
    const init: EventInit = { relatedTarget: from ?? null, pointerType: "mouse", isPrimary: true };
    fire(target, "pointerover", pointer, init);
    fire(target, "mouseover", view.MouseEvent, init);
    const entered: Element[] = [];
    for (
      let node: Element | null = target;
      node !== null && !(from?.contains(node) ?? false) && !node.contains(from ?? null);
      node = node.parentElement
    )
      entered.unshift(node);
    for (const node of entered) {
      fire(node, "pointerenter", pointer, { ...init, bubbles: false, cancelable: false });
      fire(node, "mouseenter", view.MouseEvent, { ...init, bubbles: false, cancelable: false });
    }
    fire(target, "pointermove", pointer, init);
    fire(target, "mousemove", view.MouseEvent, init);
    hovered = target;
  };

  const nextFrame = () =>
    new Promise<void>((resolve) => {
      if (typeof view.requestAnimationFrame === "function")
        view.requestAnimationFrame(() => resolve());
      else setTimeout(resolve, 16);
    });

  const scope = () => document.body;

  const single = (role: string, query: RoleQuery, found: Element[]) => {
    if (found.length > 1)
      throw new Error(
        `Expected one ${role}${query.name === undefined ? "" : ` named ${String(query.name)}`} in the accessibility tree, found ${found.length}: ${found.map(describe).join(", ")}`,
      );
    return found[0] ?? null;
  };

  const assertAlive = (target: Element) => {
    if (!target.isConnected) throw new Error(`${describe(target)} is no longer in the page`);
  };

  const driver: Driver = {
    runtime: adapter.name,
    async mount(fixture) {
      await driver.cleanup();
      container = document.createElement("div");
      document.body.append(container);
      const host = container;
      let done: (() => void | Promise<void>) | undefined;
      await adapter.settle(async () => {
        done = await adapter.mount(fixture, host);
      });
      unmount = done;
      await driver.frame();
    },
    async press(key, options = {}) {
      await pressKey(key, options);
    },
    async tab(options = {}) {
      for (let count = 0; count < (options.times ?? 1); count += 1)
        await driver.press("Tab", { shift: options.shift ?? false });
    },
    async type(text) {
      for (const character of text) await driver.press(character);
    },
    async click(target) {
      assertAlive(target);
      await pressPointer(target);
    },
    async hover(target) {
      assertAlive(target);
      await adapter.settle(() => hoverNow(target));
    },
    async unhover() {
      await adapter.settle(() => {
        leaveNow(document.body);
        hovered = undefined;
      });
    },
    async frame() {
      await adapter.settle(nextFrame);
    },
    getByRole(role, query = {}) {
      const found = single(role, query, allByRole(scope(), role, query));
      if (found === null)
        throw new Error(
          `Expected a ${role}${query.name === undefined ? "" : ` named ${String(query.name)}`} in the accessibility tree, found none. Present: ${
            Array.from(
              scope().querySelectorAll("[role], button, input, h1, h2, h3, h4, h5, h6, a[href]"),
            )
              .filter((element) => !isInaccessible(element))
              .map(describe)
              .join(", ") || "nothing"
          }`,
        );
      return found;
    },
    queryByRole(role, query = {}) {
      return single(role, query, allByRole(scope(), role, query));
    },
    getAllByRole(role, query = {}) {
      return allByRole(scope(), role, query);
    },
    focused: focusedElement,
    active() {
      const focused = focusedElement();
      if (focused === null) return null;
      return activeDescendantOf(focused) ?? focused;
    },
    async cleanup() {
      const done = unmount;
      unmount = undefined;
      hovered = undefined;
      if (done) await adapter.settle(done);
      container?.remove();
      container = undefined;
      // Whatever the runtime left focused goes back to the page.
      if (document.activeElement && document.activeElement !== document.body)
        (document.activeElement as HTMLElement).blur?.();
    },
  };
  return driver;
}
