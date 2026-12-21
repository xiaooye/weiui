import { describe, expect, it, vi } from "vitest";
import {
  type CommandPaletteItem,
  type CommandPaletteOptions,
  commandContains,
  createCommandPaletteController,
  matchesShortcut,
  storedRecent,
  type WeiUIEvent,
} from "../index";

function press(key: string, modifiers: object = {}): WeiUIEvent {
  return { key, ...modifiers };
}

const items: CommandPaletteItem[] = [
  { id: "home", label: "Home", group: "Navigation" },
  { id: "profile", label: "Profile", group: "Account" },
  { id: "settings", label: "Settings", group: "Navigation", shortcut: "Cmd+," },
  { id: "off", label: "Disabled", group: "Account", disabled: true, shortcut: "Cmd+D" },
];

function palette(overrides: Partial<CommandPaletteOptions> = {}) {
  const onOpenChange = vi.fn();
  const onSelect = vi.fn();
  const controller = createCommandPaletteController({
    id: "cp",
    items,
    onOpenChange,
    onSelect,
    ...overrides,
  });
  const key = (key: string, fields: Record<string, unknown> = {}) => {
    const event = { key, preventDefault: vi.fn(), ...fields };
    controller.getInputProps().listeners?.keydown?.(event);
    return event;
  };
  const page = (key: string, fields: Record<string, unknown> = {}) => {
    const event = { key, preventDefault: vi.fn(), ...fields };
    controller.shortcutKeydown(event);
    return event;
  };
  const labels = () => controller.getItems().map((item) => item.label);
  return { controller, onOpenChange, onSelect, key, page, labels };
}

describe("command palette: listing", () => {
  it("lists the commands under their headings, in the order the arrow keys walk them", () => {
    const { controller, labels } = palette();
    expect(controller.getGroups().map((group) => group.label)).toEqual(["Navigation", "Account"]);
    // Grouped as shown: Settings follows Home, under the same heading.
    expect(labels()).toEqual(["Home", "Settings", "Profile", "Disabled"]);
    const indexes = controller.getGroups().flatMap((group) => group.entries.map((e) => e.index));
    expect(indexes).toEqual([0, 1, 2, 3]);
  });

  it("puts a command without a heading in a group with no label", () => {
    const { controller } = palette({ items: [{ id: "a", label: "Alone" }] });
    const groups = controller.getGroups();
    expect(groups.map((group) => group.label)).toEqual([undefined]);
    for (const group of groups)
      expect(controller.getGroupProps(group).attributes).toMatchObject({
        role: "group",
        "aria-label": undefined,
      });
  });

  it("narrows by label or heading while searching, in one unlabelled group", () => {
    const { controller, labels } = palette();
    controller.setQuery("set");
    expect(labels()).toEqual(["Settings"]);
    controller.setQuery("account");
    expect(labels()).toEqual(["Profile", "Disabled"]);
    expect(controller.getGroups()).toHaveLength(1);
    expect(controller.getGroups()[0]?.label).toBeUndefined();
    controller.setQuery("zzz");
    expect(controller.getGroups()).toEqual([]);
  });

  it("takes a filter of the owner's, which may rank, and keeps its order", () => {
    const filter = vi.fn((list: readonly CommandPaletteItem[]) => [...list].reverse());
    const { controller, labels } = palette({ filter: () => filter });
    controller.setQuery("   ");
    // A blank search shows everything without asking the filter.
    expect(filter).not.toHaveBeenCalled();
    controller.setQuery("x");
    expect(labels()).toEqual(["Disabled", "Settings", "Profile", "Home"]);
    // Asked again for the same search, it is not run again.
    labels();
    controller.getItemProps(0);
    expect(filter).toHaveBeenCalledTimes(1);
  });

  it("shows nothing while loading, and says so on the list", () => {
    let loading = true;
    const { controller } = palette({ loading: () => loading });
    expect(controller.getItems()).toEqual([]);
    expect(controller.getListProps().attributes?.["aria-busy"]).toBe(true);
    expect(controller.getLoadingProps().attributes?.["aria-live"]).toBe("polite");
    loading = false;
    expect(controller.getItems()).toHaveLength(4);
    expect(controller.getListProps().attributes?.["aria-busy"]).toBeUndefined();
  });

  it("commandContains matches label or heading, case aside", () => {
    expect(commandContains(items, "NAV").map((item) => item.id)).toEqual(["home", "settings"]);
  });
});

describe("command palette: keyboard", () => {
  it("moves the highlight with the arrows, skipping disabled commands, without wrapping", () => {
    const { controller, key } = palette();
    expect(controller.getState().highlightedIndex).toBe(0);
    expect(key("ArrowDown").preventDefault).toHaveBeenCalled();
    key("ArrowDown");
    expect(controller.getState().highlightedIndex).toBe(2);
    // Only the disabled command lies ahead: the highlight stays.
    key("ArrowDown");
    expect(controller.getState().highlightedIndex).toBe(2);
    key("ArrowUp");
    key("ArrowUp");
    key("ArrowUp");
    expect(controller.getState().highlightedIndex).toBe(0);
  });

  it("runs the highlighted command on Enter, and closes", () => {
    const { controller, key, onSelect, onOpenChange } = palette({ open: () => true });
    key("ArrowDown");
    const enter = key("Enter");
    expect(enter.preventDefault).toHaveBeenCalled();
    expect(onSelect).toHaveBeenCalledWith(items[2]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(controller.isOpen()).toBe(true);
  });

  it("runs a command's own onSelect before the palette's", () => {
    const calls: string[] = [];
    const own: CommandPaletteItem = {
      id: "save",
      label: "Save",
      onSelect: () => calls.push("own"),
    };
    const off: CommandPaletteItem = {
      id: "off",
      label: "Off",
      disabled: true,
      onSelect: () => calls.push("off"),
    };
    const controller = createCommandPaletteController({
      id: "cp",
      items: [own, off],
      onSelect: () => calls.push("palette"),
    });
    controller.select(own);
    controller.select(off);
    expect(calls).toEqual(["own", "palette"]);
  });

  it("closes on a press outside, unless the owner prevents it", () => {
    let open = true;
    const controller = createCommandPaletteController({
      id: "cp",
      items,
      open: () => open,
      onOpenChange: (next) => {
        open = next;
      },
    });
    const event: WeiUIEvent = {
      defaultPrevented: false,
      preventDefault() {
        event.defaultPrevented = true;
      },
    };
    controller.interactOutside(event, (pressed) => pressed.preventDefault?.());
    expect(open).toBe(true);
    controller.interactOutside({});
    expect(open).toBe(false);
  });

  it("does not run a disabled command", () => {
    const { controller, onSelect } = palette({ open: () => true });
    controller.highlight(3);
    controller.getInputProps().listeners?.keydown?.({ key: "Enter" });
    controller.getItemProps(3).listeners?.click?.({});
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("keeps focus in the search field on a press on any command, a disabled one too", () => {
    const { controller } = palette({ open: () => true });
    for (const index of [0, 3]) {
      const press = { preventDefault: vi.fn() };
      controller.getItemProps(index).listeners?.mousedown?.(press);
      expect(press.preventDefault).toHaveBeenCalled();
    }
  });

  it("closes on Escape, leaving the key to the page", () => {
    const { key, onOpenChange } = palette({ open: () => true });
    expect(key("Escape").preventDefault).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("resets the highlight to the first command as the search changes", () => {
    const { controller, key } = palette();
    key("ArrowDown");
    controller.setQuery("p");
    expect(controller.getState()).toMatchObject({ query: "p", highlightedIndex: 0 });
  });
});

describe("command palette: open state", () => {
  it("holds its own open state when the owner does not", () => {
    const { controller, onOpenChange } = palette();
    expect(controller.isOpen()).toBe(false);
    controller.open();
    expect(controller.isOpen()).toBe(true);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    controller.toggle();
    expect(controller.isOpen()).toBe(false);
  });

  it("follows the owner's value, and only reports what is asked", () => {
    let open: boolean | undefined = true;
    const { controller, onOpenChange } = palette({ open: () => open });
    controller.close();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(controller.isOpen()).toBe(true);
    open = false;
    expect(controller.isOpen()).toBe(false);
    expect(controller.getContentProps().attributes?.["data-state"]).toBe("closed");
  });

  it("starts each opening with a blank search and the first command highlighted", () => {
    const { controller, key } = palette();
    controller.setQuery("pro");
    key("ArrowDown");
    controller.opened();
    expect(controller.getState()).toMatchObject({ query: "", highlightedIndex: 0 });
  });

  it("closes on a press on the backdrop itself, not on the dialog inside it", () => {
    const { controller, onOpenChange } = palette({ open: () => true });
    const backdrop = {};
    controller.getOverlayProps().listeners?.click?.({ target: {}, currentTarget: backdrop });
    expect(onOpenChange).not.toHaveBeenCalled();
    controller.getOverlayProps().listeners?.click?.({ target: backdrop, currentTarget: backdrop });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("leaves a press on the backdrop to `interactOutside` where presses outside are reported", () => {
    const { controller, onOpenChange } = palette({
      open: () => true,
      outsideInteraction: "reported",
    });
    expect(controller.getOverlayProps().listeners).toBeUndefined();
    const press = () => new Event("interactoutside", { cancelable: true });
    controller.interactOutside(press(), (event) => event.preventDefault?.());
    expect(onOpenChange).not.toHaveBeenCalled();
    controller.interactOutside(press());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe("command palette: shortcuts", () => {
  it("opens and closes on Cmd+K or Ctrl+K", () => {
    const { controller, page } = palette();
    expect(page("k", { metaKey: true }).preventDefault).toHaveBeenCalled();
    expect(controller.isOpen()).toBe(true);
    page("K", { ctrlKey: true });
    expect(controller.isOpen()).toBe(false);
    page("k");
    expect(controller.isOpen()).toBe(false);
  });

  it("runs a command by its shortcut only while open, and never a disabled one", () => {
    let open = false;
    const { page, onSelect } = palette({ open: () => open });
    page(",", { metaKey: true });
    expect(onSelect).not.toHaveBeenCalled();
    open = true;
    page("d", { metaKey: true });
    expect(onSelect).not.toHaveBeenCalled();
    const event = page(",", { metaKey: true });
    expect(event.preventDefault).toHaveBeenCalled();
    expect(onSelect).toHaveBeenCalledWith(items[2]);
  });

  it("matchesShortcut reads modifiers and the key", () => {
    expect(matchesShortcut("Ctrl+Shift+P", press("P", { ctrlKey: true, shiftKey: true }))).toBe(
      true,
    );
    expect(matchesShortcut("Ctrl+Shift+P", press("p", { ctrlKey: true }))).toBe(false);
    expect(matchesShortcut("⌘S", press("s", { metaKey: true }))).toBe(false);
    // A key pressed with Cmd is another shortcut than the bare key.
    expect(matchesShortcut("P", press("p", { metaKey: true }))).toBe(false);
    expect(matchesShortcut("Alt+X", press("x", { altKey: true }))).toBe(true);
  });
});

describe("command palette: recent commands", () => {
  function keeper(initial: string[]) {
    let stored = initial;
    return {
      read: vi.fn(() => stored),
      write: vi.fn((ids: readonly string[]) => {
        stored = [...ids];
      }),
    };
  }

  it("reads them as the palette opens and lists them first, while nothing is searched", () => {
    const recent = keeper(["profile", "gone"]);
    const { controller, labels } = palette({ recent });
    controller.opened();
    expect(recent.read).toHaveBeenCalled();
    expect(controller.getGroups()[0]).toMatchObject({
      key: "recent",
      label: "Recent",
      recent: true,
    });
    expect(labels()).toEqual(["Profile", "Home", "Settings", "Disabled"]);
    controller.setQuery("pro");
    expect(controller.getGroups().some((group) => group.recent)).toBe(false);
  });

  it("remembers a command run, most recent first, at most five", () => {
    const recent = keeper(["a", "b", "c", "d", "home"]);
    const { controller } = palette({ recent });
    controller.opened();
    controller.select(items[2] as CommandPaletteItem);
    expect(recent.write).toHaveBeenLastCalledWith(["settings", "a", "b", "c", "d"]);
    controller.select(items[0] as CommandPaletteItem);
    expect(controller.getState().recent).toEqual(["home", "settings", "a", "b", "c"]);
  });

  it("remembers nothing without a place to keep them", () => {
    const { controller } = palette();
    controller.select(items[0] as CommandPaletteItem);
    expect(controller.getState().recent).toEqual([]);
  });
});

describe("command palette: not modal", () => {
  it("is modal by default; with `modal: false` it does not say so, and Escape and a press outside close it", () => {
    expect(palette().controller.isModal()).toBe(true);
    const { controller, key } = palette({ modal: false });
    controller.open();
    expect(controller.isModal()).toBe(false);
    expect(controller.getContentProps().attributes?.["aria-modal"]).toBeUndefined();
    expect(controller.getContentProps().attributes?.role).toBe("dialog");
    key("Escape");
    expect(controller.isOpen()).toBe(false);
    controller.open();
    controller.interactOutside({});
    expect(controller.isOpen()).toBe(false);
  });

  it("asks `onInteractOutside` before a press outside closes it, and stays open when refused", () => {
    const { controller } = palette();
    controller.open();
    const ask = vi.fn((event: WeiUIEvent) => event.preventDefault?.());
    const event: WeiUIEvent = { defaultPrevented: false };
    event.preventDefault = () => {
      event.defaultPrevented = true;
    };
    controller.interactOutside(event, ask);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(controller.isOpen()).toBe(true);
  });
});

describe("command palette: ARIA", () => {
  it("wires the input to the list and the highlighted command", () => {
    const { controller, key } = palette({ open: () => true, label: "Commands" });
    expect(controller.getContentProps().attributes).toMatchObject({
      role: "dialog",
      "aria-label": "Commands",
      "aria-modal": "true",
    });
    expect(controller.getOverlayProps().attributes?.role).toBe("presentation");
    const list = controller.getListProps().attributes;
    expect(list).toMatchObject({ role: "listbox", id: "cp-list" });
    key("ArrowDown");
    expect(controller.getInputProps().attributes).toMatchObject({
      role: "combobox",
      "aria-expanded": true,
      "aria-controls": "cp-list",
      "aria-autocomplete": "list",
      "aria-activedescendant": "cp-item-settings",
      value: "",
    });
    expect(controller.getItemProps(1).attributes).toMatchObject({
      id: "cp-item-settings",
      role: "option",
      "aria-selected": true,
      "data-highlighted": "",
    });
    expect(controller.getItemProps(0).attributes).toMatchObject({
      "aria-selected": false,
      "data-highlighted": undefined,
    });
    expect(controller.getItemProps(3).attributes).toMatchObject({
      "aria-disabled": true,
      "data-disabled": "",
    });
  });

  it("names each command by its label alone, its shortcut said as its key shortcut", () => {
    const { controller } = palette();
    // Listed: Settings (with a shortcut) first under Navigation, then Home.
    expect(controller.getItemProps(1).attributes).toMatchObject({
      "aria-label": "Settings",
      "aria-keyshortcuts": "Meta+,",
    });
    expect(controller.getItemProps(0).attributes?.["aria-label"]).toBe("Home");
    expect(controller.getItemProps(0).attributes?.["aria-keyshortcuts"]).toBeUndefined();
    const other = createCommandPaletteController({
      id: "cp",
      items: [{ id: "save", label: "Save", shortcut: "mod+shift+s" }],
      platform: "other",
    });
    expect(other.getItemProps(0).attributes?.["aria-keyshortcuts"]).toBe("Control+Shift+S");
    const unknown = createCommandPaletteController({
      id: "cp",
      items: [{ id: "save", label: "Save", shortcut: "mod+enter" }],
    });
    // Either modifier runs it while the platform is not known: both are said.
    expect(unknown.getItemProps(0).attributes?.["aria-keyshortcuts"]).toBe(
      "Control+Enter Meta+Enter",
    );
  });

  it("names the dialog by default, and points at nothing when nothing matches", () => {
    const { controller } = palette();
    expect(controller.getContentProps().attributes?.["aria-label"]).toBe("Command palette");
    controller.setQuery("zzz");
    expect(controller.getInputProps().attributes?.["aria-activedescendant"]).toBeUndefined();
  });
});

describe("command-palette: storedRecent", () => {
  it("keeps the last five ids under its key, and reads nothing unreadable", () => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    });
    const recent = storedRecent("palette");
    expect(recent.read()).toEqual([]);
    recent.write(["a", "b", "c", "d", "e", "f"]);
    expect(localStorage.getItem("palette")).toBe(JSON.stringify(["a", "b", "c", "d", "e"]));
    expect(storedRecent("palette").read()).toEqual(["a", "b", "c", "d", "e"]);
    localStorage.setItem("palette", "{not json");
    expect(recent.read()).toEqual([]);
    vi.unstubAllGlobals();
    // No storage (a server): nothing read, nothing thrown.
    expect(storedRecent("palette").read()).toEqual([]);
    storedRecent("palette").write(["a"]);
  });
});
