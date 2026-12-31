/*
 * Elements' fixtures for the behavior scenarios (`@weiui/scenarios`): for each fixture name, the
 * contract's data — labels, items, values, flags — printed as the HTML a consumer writes by the
 * markup helper (`scripts/markup.ts`), from each family's anatomy (read from Core's blueprints);
 * a family's first fixture is its README example (`scripts/examples.ts`). Where the page itself
 * reacts to an element's events, the few lines of script it adds (`wire`).
 */
import { toast } from "@weiui/core";
import type { PromptAttachment } from "@weiui/core/ai";
import type { FixtureName } from "@weiui/scenarios";
import { anatomies } from "../../scripts/anatomy.generated";
import {
  COMMANDS,
  examples,
  FILES,
  march,
  message,
  options,
  type TASKS,
  TOPPINGS,
  type Turn,
} from "../../scripts/examples";
import { type Assignments, type Child, family, part, printMarkup, tag } from "../../scripts/markup";

export interface ElementsFixture {
  /** What it is, as data: printed, it is `html` and `properties`. */
  readonly content: Child;
  readonly html: string;
  /** Complex props, set by script on the element of each `id` once it is in the page. */
  readonly properties: Assignments;
  /** What the page does with the elements' events, once they are in it; returns its undoing. */
  readonly wire?: (container: HTMLElement) => () => void;
}

type Wire = (container: HTMLElement) => () => void;

const fixture = (content: Child, wire?: Wire): ElementsFixture => {
  const { html, properties } = printMarkup(anatomies, content);
  return wire === undefined ? { content, html, properties } : { content, html, properties, wire };
};
/** A family's README example. */
const example = (name: string) => examples[name] as Child;
/** The children of a family's example, to print them in another of the family. */
const childrenOf = (name: string) => (examples[name] as { readonly children: Child }).children;

/* ── The page around the elements ────────────────────────────────────────────────────────────── */

const button = (text: string, props: Record<string, string> = {}) =>
  tag("button", { type: "button", ...props }, text);
const status = (text: string, label?: string) =>
  tag("p", { role: "status", ...(label === undefined ? {} : { "aria-label": label }) }, text);
const label = (target: string, text: string) => tag("label", { for: target }, text);

/** An icon-only Button: its icon in its `startIcon` slot, its name its `aria-label`. */
const iconOnly = (label: string) =>
  family("Button", { iconOnly: true, "aria-label": label, $slots: { startIcon: "✕" } });
/** The form harness (`FORM_HARNESS`): a form "Order" around the content, its buttons and status. */
const harness = (...content: Child[]) =>
  tag(
    "form",
    { "aria-label": "Order" },
    content,
    tag("button", { type: "submit" }, "Submit"),
    tag("button", { type: "reset" }, "Reset"),
    status("Not submitted", "Form data"),
  );

/**
 * The entries a browser's `FormData` holds for `form`, in tree order: its native controls', and
 * each form-associated element's value as it handed it over (`ElementInternals`). A browser's
 * own `FormData` holds them all; a test DOM's leaves the elements' out, which the stand-ins
 * recorded instead.
 */
function entries(form: HTMLFormElement): string[] {
  const out: string[] = [];
  const add = (name: string, value: unknown) => {
    if (value instanceof FormData) for (const [key, each] of value) add(key, each);
    else if (typeof value === "string") out.push(`${name}=${value}`);
    else if (value instanceof File) out.push(`${name}=${value.name}`);
  };
  const nodes = Array.from(form.querySelectorAll<HTMLElement>("*"));
  // A browser lays the page out (its root has a width), and its own `FormData` is the truth.
  if (document.documentElement.getBoundingClientRect().width > 0) {
    for (const [name, value] of new FormData(form)) add(name, value);
    return out;
  }
  for (const node of nodes) {
    const internals = (node as unknown as { internals?: { formValue?: unknown } }).internals;
    if (internals !== undefined && node.localName.startsWith("wui-")) {
      if (!node.hasAttribute("disabled")) add(node.getAttribute("name") ?? "", internals.formValue);
      continue;
    }
    if (
      !(
        node instanceof HTMLInputElement ||
        node instanceof HTMLSelectElement ||
        node instanceof HTMLTextAreaElement
      )
    )
      continue;
    if (node.name === "" || node.disabled) continue;
    if (node instanceof HTMLSelectElement)
      for (const option of Array.from(node.selectedOptions)) add(node.name, option.value);
    else if (node instanceof HTMLTextAreaElement) add(node.name, node.value);
    else if (["submit", "reset", "button", "image"].includes(node.type)) continue;
    else if (node.type === "checkbox" || node.type === "radio") {
      if (node.checked) add(node.name, node.value);
    } else if (node.type === "file")
      for (const file of Array.from(node.files ?? [])) add(node.name, file);
    else add(node.name, node.value);
  }
  return out;
}

/**
 * The harness's page script: a submit is prevented, and the status reads the form's data. A
 * reset reaches the form-associated elements too, as a browser's does (a test DOM calls no
 * `formResetCallback`).
 */
function formHarness(container: HTMLElement): () => void {
  const order = container.querySelector('form[aria-label="Order"]') as HTMLFormElement;
  const shown = order.querySelector('[role="status"][aria-label="Form data"]') as HTMLElement;
  const submit = (event: Event) => {
    event.preventDefault();
    const found = entries(order);
    shown.textContent = found.length === 0 ? "Empty" : found.join(", ");
  };
  const reset = () => {
    for (const node of Array.from(order.querySelectorAll("*")))
      (node as { formResetCallback?: () => void }).formResetCallback?.();
  };
  order.addEventListener("submit", submit);
  order.addEventListener("reset", reset);
  return () => {
    order.removeEventListener("submit", submit);
    order.removeEventListener("reset", reset);
  };
}

/** Several page scripts as one. */
const both =
  (...wires: Wire[]): Wire =>
  (container) => {
    const undo = wires.map((wire) => wire(container));
    return () => {
      for (const each of undo) each();
    };
  };

/** A listener on the first element matching `selector`; returns its undoing. */
function on(
  container: HTMLElement,
  selector: string,
  type: string,
  listener: (event: Event) => void,
): () => void {
  const target = container.querySelector(selector) as HTMLElement;
  target.addEventListener(type, listener);
  return () => target.removeEventListener(type, listener);
}

/** A menu open at first, of two items; the page names the chosen one in its status. */
const menuOpenInitially = () =>
  fixture(
    [
      family(
        "Menu",
        { defaultOpen: true },
        part("trigger", {}, "Actions"),
        part("content", {}, part("item", {}, "Copy"), part("item", {}, "Paste")),
      ),
      status("Last action: none"),
    ],
    (container) =>
      on(container, "wui-menu", "select", (event) => {
        const shown = container.querySelector('[role="status"]') as HTMLElement;
        shown.textContent = `Last action: ${(event.target as HTMLElement).textContent?.trim()}`;
      }),
  );

/** A speed dial that opens on `trigger`, its status and a button after it. */
const speedDial = (trigger: "click" | "hover") =>
  fixture(
    [
      family("SpeedDial", { label: "Quick actions", trigger }, childrenOf("SpeedDial")),
      status("Last action: none"),
      button("Elsewhere"),
    ],
    // Choosing an action runs it: the page names it.
    (container) =>
      on(container, "wui-speed-dial", "click", (event) => {
        const action = (event.target as Element).closest('[data-part="action"]');
        if (action === null) return;
        const shown = container.querySelector('[role="status"]') as HTMLElement;
        shown.textContent = `Last action: ${action.getAttribute("data-label")}`;
      }),
  );

/**
 * The command palette, opened from a button; each command it runs says it was the last. `late`:
 * written open (its `open` attribute), its `items` set after it went up open with none, as a page
 * that loads them sets them.
 */
const commandPalette = (loading: boolean, late = false) =>
  fixture(
    [
      button("Open commands", { id: "open-commands" }),
      family("CommandPalette", {
        label: "Commands",
        loading,
        $host: late ? { id: "commands", open: "" } : { id: "commands" },
      }),
      status("Last command: none"),
    ],
    // The page's commands: each runs its own `onSelect`, a function, given by script.
    (container) => {
      const palette = container.querySelector("wui-command-palette") as HTMLElement & {
        items?: unknown;
        open?: boolean;
      };
      const shown = container.querySelector('[role="status"]') as HTMLElement;
      palette.items = COMMANDS.map((command) => ({
        ...command,
        onSelect: () => {
          shown.textContent = `Last command: ${command.label}`;
        },
      }));
      return on(container, "#open-commands", "click", () => {
        palette.open = true;
      });
    },
  );

/** Prints `content` and puts it after `node`: what a page adds as it goes. */
const insertAfter = (node: Element, content: Child) =>
  node.insertAdjacentHTML("afterend", printMarkup(anatomies, content).html);

interface ConfirmationFixture {
  readonly title?: string;
  readonly description?: string;
  /** Shown at once, its arguments streaming, with "Finish arguments" instead of "Ask". */
  readonly streamingFirst?: boolean;
  /** More of its props (`focusOnAppear`, `destructive`, …). */
  readonly more?: Record<string, unknown>;
}

/** A confirmation the owner answers a second after a choice is made, with the status it asked for. */
function confirmationFixture({
  title = "Send the email",
  description = "To the whole team.",
  streamingFirst = false,
  more = {},
}: ConfirmationFixture = {}): ElementsFixture {
  const confirmation = family(
    "Confirmation",
    { title, description, status: "pending", streaming: streamingFirst, ...more },
    part("details", {}, tag("label", {}, tag("input", { type: "checkbox" }), " Always allow")),
  );
  const first = streamingFirst
    ? button("Finish arguments", { id: "finish" })
    : button("Ask", { id: "ask" });
  return fixture(
    streamingFirst ? [first, confirmation] : first,
    // The page shows it, and answers a choice a second later.
    (container) => {
      const timers = new Set<ReturnType<typeof setTimeout>>();
      const answer = (status: string) => (event: Event) => {
        const shown = event.currentTarget as HTMLElement;
        const timer = setTimeout(() => {
          timers.delete(timer);
          shown.setAttribute("status", status);
        }, 1000);
        timers.add(timer);
      };
      const wire = (shown: HTMLElement) => {
        shown.addEventListener("approve", answer("approved"));
        shown.addEventListener("deny", answer("denied"));
        shown.addEventListener("edit", answer("edited"));
      };
      const present = container.querySelector<HTMLElement>("wui-confirmation");
      if (present) wire(present);
      const undo = on(container, streamingFirst ? "#finish" : "#ask", "click", (event) => {
        if (streamingFirst) {
          container.querySelector("wui-confirmation")?.removeAttribute("streaming");
          return;
        }
        if (container.querySelector("wui-confirmation")) return;
        insertAfter(event.currentTarget as Element, confirmation);
        wire(container.querySelector("wui-confirmation") as HTMLElement);
      });
      return () => {
        undo();
        for (const timer of timers) clearTimeout(timer);
      };
    },
  );
}

/** Each task of `tasks`, changed by `change`, children included. */
type Task = (typeof TASKS)[number] & { children?: readonly Task[] };
const mapTasks = (tasks: readonly Task[], change: (task: Task) => Task): Task[] =>
  tasks.map((task) => {
    const changed = change(task);
    return task.children === undefined
      ? changed
      : { ...changed, children: mapTasks(task.children, change) };
  });

/** Brings a message on the page in step with its turn: its status, error and text. */
function showTurn(shown: HTMLElement, turn: Turn): void {
  // The error first: the status that says it failed is heard with it.
  (shown as HTMLElement & { error?: unknown }).error = turn.error;
  if (turn.status === undefined) shown.removeAttribute("status");
  else shown.setAttribute("status", turn.status);
  const text = shown.querySelector("wui-streaming-text") as HTMLElement;
  text.setAttribute("text", turn.text);
  text.toggleAttribute("streaming", turn.status === "streaming");
}

/** A conversation the page's buttons move on: a turn sent, a response started, streamed, ended. */
const conversation = (announce?: string) =>
  fixture(
    [
      family(
        "MessageList",
        { count: 2, ...(announce === undefined ? {} : { announce }) },
        childrenOf("MessageList"),
      ),
      tag(
        "div",
        { style: "display: flex; flex-wrap: wrap; gap: 0.5rem" },
        button("Send", { id: "send" }),
        button("Start response", { id: "start" }),
        button("Stream", { id: "stream" }),
        button("Finish", { id: "finish" }),
        button("Stop", { id: "stop" }),
        button("Fail", { id: "fail" }),
      ),
    ],
    (container) => {
      const list = container.querySelector("wui-message-list") as HTMLElement;
      const content = list.querySelector('[data-part="content"]') as HTMLElement;
      const turns: Turn[] = [
        { id: "c1", role: "user", text: "What is WeiUI?" },
        { id: "c2", role: "assistant", text: "A design system." },
      ];
      let next = 0;
      const add = (turn: Omit<Turn, "id">) => {
        next += 1;
        const added = { id: `new-${next}`, ...turn } as Turn;
        turns.push(added);
        content.insertAdjacentHTML(
          "beforeend",
          printMarkup(anatomies, message(added, turns.length - 1, true)).html,
        );
        list.setAttribute("count", String(turns.length));
      };
      /** Changes the newest assistant message. */
      const latest = (change: (turn: Turn) => Turn) => {
        const at = turns.map((turn) => turn.role).lastIndexOf("assistant");
        const changed = change(turns[at] as Turn);
        turns[at] = changed;
        showTurn(container.querySelector(`[id="${changed.id}"]`) as HTMLElement, changed);
      };
      const clicks: [string, () => void][] = [
        ["send", () => add({ role: "user", text: "Hello" })],
        ["start", () => add({ role: "assistant", text: "", status: "streaming" })],
        [
          "stream",
          () => latest((turn) => ({ ...turn, text: `${turn.text}First sentence. Second sen` })),
        ],
        [
          "finish",
          () => latest((turn) => ({ ...turn, text: `${turn.text}tence.`, status: "complete" })),
        ],
        ["stop", () => latest((turn) => ({ ...turn, status: "stopped" }))],
        [
          "fail",
          () =>
            latest((turn) => ({ ...turn, status: "error", error: { message: "Network lost" } })),
        ],
      ];
      const undo = clicks.map(([id, run]) => on(container, `#${id}`, "click", run));
      return () => {
        for (const each of undo) each();
      };
    },
  );

/** The sending half of a prompt's page: its list "Sent". */
const SENT = tag("ul", { "aria-label": "Sent" });
/** Adds `text` to the list "Sent". */
const send = (container: HTMLElement, text: string) => {
  const item = document.createElement("li");
  item.textContent = text;
  container.querySelector('[aria-label="Sent"]')?.append(item);
};

/** A prompt that sends to the list "Sent", streams the answer until "Finish response", and stops. */
const prompt = (...inside: Child[]) =>
  fixture(
    [
      family("PromptInput", {}, part("textarea"), inside, part("toolbar", {}, part("submit"))),
      SENT,
      button("Finish response", { id: "finish-response" }),
    ],
    (container) => {
      const input = container.querySelector("wui-prompt-input") as HTMLElement & {
        onSubmit?: (text: string, details: unknown) => void;
      };
      const stopped = () => container.querySelector("#stopped");
      input.onSubmit = (text) => {
        send(container, text);
        input.setAttribute("streaming", "");
        stopped()?.remove();
      };
      return both(
        (box) =>
          on(box, "wui-prompt-input", "stop", () => {
            input.removeAttribute("streaming");
            if (stopped() === null)
              (box.querySelector('[aria-label="Sent"]') as HTMLElement).insertAdjacentHTML(
                "afterend",
                '<div id="stopped" role="status">Stopped</div>',
              );
          }),
        (box) => on(box, "#finish-response", "click", () => input.removeAttribute("streaming")),
      )(container);
    },
  );

/** The page's half of a prompt that sends: its `onSubmit` adds the text to "Sent". */
const sending = (container: HTMLElement): (() => void) => {
  const input = container.querySelector("wui-prompt-input") as HTMLElement & {
    onSubmit?: (text: string, details: unknown) => void;
  };
  input.onSubmit = (text) => send(container, text);
  return () => {
    input.onSubmit = undefined;
  };
};

/**
 * A page that hands the element `name` (`onSubmit`, `onComplete`) one of two handlers: "first",
 * then "second" once "Replace handler" is pressed — set again as a property, the element staying
 * up. Each call adds "<handler>: <value>" to the list `list`.
 */
const replacedHandler =
  (selector: string, name: string, list: string): Wire =>
  (container) => {
    const element = container.querySelector(selector) as HTMLElement & Record<string, unknown>;
    const by = (handler: string) => (value: string) => {
      const item = document.createElement("li");
      item.textContent = `${handler}: ${value}`;
      container.querySelector(`[aria-label="${list}"]`)?.append(item);
    };
    element[name] = by("first");
    const undo = on(container, "#replace-handler", "click", () => {
      element[name] = by("second");
    });
    return () => {
      undo();
      element[name] = undefined;
    };
  };

/** An attachment as the page marks it: uploading, part of the way. */
type Attachment = PromptAttachment;
const uploading = (each: Attachment): Attachment => ({
  ...each,
  status: "uploading",
  progress: 40,
  error: undefined,
});

/* ── The fixtures ────────────────────────────────────────────────────────────────────────────── */

const written = {
  accordion: fixture([example("Accordion"), button("After")]),
  "accordion-multiple": fixture([
    family("Accordion", { type: "multiple" }, childrenOf("Accordion")),
    button("After"),
  ]),
  checkbox: fixture(example("Checkbox")),
  switch: fixture(example("Switch")),
  "switch-track-labels": fixture(
    family("Switch", { label: "Dark mode", $slots: { onLabel: "on", offLabel: "off" } }),
  ),
  dialog: fixture(example("Dialog")),
  popover: fixture([
    example("Popover"),
    button("Elsewhere"),
    tag("textarea", { "aria-label": "Notes", rows: "2", readonly: "" }, "Notes ".repeat(60)),
  ]),
  menu: fixture(
    [example("Menu"), button("Next"), status("Last action: none")],
    // The chosen item dispatches `select`; the page names it by the item's text.
    (container) =>
      on(container, "wui-menu", "select", (event) => {
        const shown = container.querySelector('[role="status"]') as HTMLElement;
        shown.textContent = `Last action: ${(event.target as HTMLElement).textContent?.trim()}`;
      }),
  ),
  select: fixture([example("Select"), button("Elsewhere")]),
  combobox: fixture(
    [example("Combobox"), button("Elsewhere")],
    // The page filters its list: an item it hides is not one the combobox offers.
    (container) =>
      on(container, "wui-combobox", "input-value-change", (event) => {
        const text = String((event as CustomEvent<string>).detail).toLowerCase();
        for (const item of container.querySelectorAll<HTMLElement>('[data-part="item"]'))
          item.hidden = !(item.textContent ?? "").toLowerCase().includes(text);
      }),
  ),
  tabs: fixture(example("Tabs")),
  "tabs-vertical": fixture(
    family("Tabs", { value: "profile", orientation: "vertical" }, childrenOf("Tabs")),
  ),
  tooltip: fixture([
    family(
      "Tooltip",
      {},
      part("trigger", {}, tag("button", { type: "button" }, "Save")),
      part("content", {}, "Save changes", part("arrow", {})),
    ),
    button("Other"),
  ]),
  "tooltip-open-initially": fixture([
    family(
      "Tooltip",
      { defaultOpen: true },
      part("trigger", {}, tag("button", { type: "button" }, "Save")),
      part("content", {}, "Save changes"),
    ),
    button("Other"),
  ]),
  "dialog-open-initially": fixture(
    family(
      "Dialog",
      { defaultOpen: true },
      part("trigger", {}, "Edit profile"),
      part("overlay"),
      part(
        "content",
        {},
        part("title", {}, "Edit profile"),
        part("description", {}, "Change your name, then save."),
        tag("label", {}, "Name ", tag("input", { type: "text", name: "name" })),
        part("close", {}, "Cancel"),
      ),
    ),
  ),
  "dialog-in-container": fixture([
    tag("section", { "aria-label": "Preview", id: "preview" }),
    tag(
      "div",
      { id: "page" },
      family(
        "Dialog",
        { defaultOpen: true },
        part("trigger", {}, "Edit profile"),
        part(
          "content",
          { to: "#preview" },
          part("title", {}, "Edit profile"),
          part("close", {}, "Cancel"),
        ),
      ),
    ),
  ]),
  // A prop on by default is turned off in words: an absent attribute would leave it on.
  "overlays-not-modal": fixture(
    [
      button("Behind", { id: "behind", style: "margin-block-start: 70vh" }),
      tag("div", { role: "status" }, "Behind pressed: 0"),
      family(
        "Drawer",
        { modal: "false" },
        part("trigger", {}, "Filters"),
        part("content", { "aria-label": "Filters" }, part("close", {}, "Close")),
      ),
      family(
        "Dialog",
        { modal: "false" },
        part("trigger", {}, "Profile"),
        part("content", { "aria-label": "Profile" }, part("close", {}, "Close")),
      ),
      family("CommandPalette", { label: "Commands", modal: "false" }),
    ],
    (container) => {
      const palette = container.querySelector("wui-command-palette") as HTMLElement & {
        items?: unknown;
      };
      palette.items = [{ id: "new", label: "New file" }];
      let presses = 0;
      return on(container, "#behind", "click", () => {
        presses += 1;
        const shown = container.querySelector('[role="status"]') as HTMLElement;
        shown.textContent = `Behind pressed: ${presses}`;
      });
    },
  ),
  // Each overlay asks with the `interact-outside` event, which bubbles: the page hears them all.
  "overlays-interact-outside": fixture(
    [
      tag("label", {}, tag("input", { type: "checkbox", id: "keep" }), " Keep open"),
      // Below where an open palette is drawn (the top of the viewport).
      button("Elsewhere", { style: "margin-block-start: 70vh" }),
      tag("div", { role: "status" }, "Outside presses: 0"),
      family(
        "Menu",
        {},
        part("trigger", {}, "Actions"),
        part("content", {}, part("item", {}, "Copy")),
      ),
      family("CommandPalette", { label: "Commands" }),
      family("SpeedDial", { label: "Quick actions" }, childrenOf("SpeedDial")),
    ],
    (container) => {
      const palette = container.querySelector("wui-command-palette") as HTMLElement & {
        items?: unknown;
      };
      palette.items = [{ id: "new", label: "New file" }];
      let presses = 0;
      const asked = (event: Event) => {
        presses += 1;
        const shown = container.querySelector('[role="status"]') as HTMLElement;
        shown.textContent = `Outside presses: ${presses}`;
        if ((container.querySelector("#keep") as HTMLInputElement).checked) event.preventDefault();
      };
      container.addEventListener("interact-outside", asked);
      return () => container.removeEventListener("interact-outside", asked);
    },
  ),
  "popover-open-initially": fixture([
    family(
      "Popover",
      { defaultOpen: true },
      part("trigger", {}, "Settings"),
      part(
        "content",
        { "aria-label": "Display settings" },
        tag("label", {}, "Width ", tag("input", { type: "text", name: "width" })),
        part("close", {}, "Done"),
      ),
    ),
    button("Elsewhere"),
  ]),
  "menu-open-initially": menuOpenInitially(),
  // Elements has no `asChild`: a part renders its own element, and the trigger's is a button. The
  // consumer's content goes into it, as in `menu-open-initially` (a `wui-button` would nest buttons).
  "menu-open-initially-as-child": menuOpenInitially(),
  "button-icons": fixture([
    family("Button", { $slots: { startIcon: "★", endIcon: "→" } }, "Save"),
    iconOnly("Close"),
    family("Stack", {}, iconOnly("Close in column")),
    family("Stack", { direction: "row" }, iconOnly("Close in row")),
    family("Grid", { columns: 1 }, iconOnly("Close in grid")),
  ]),
  button: fixture(
    [example("Button"), status("Saves: 0, uploads: 0", "Activity")],
    // The page's own script: counts, the toggle's pressed state, and the upload's loading.
    (container) => {
      const [save, bold, remove, upload, finish] = Array.from(
        container.querySelectorAll<HTMLButtonElement>("wui-button > button"),
      ) as HTMLButtonElement[];
      const shown = container.querySelector('[role="status"]') as HTMLElement;
      const uploader = upload?.parentElement as HTMLElement;
      let saves = 0;
      let uploads = 0;
      const show = () => {
        shown.textContent = `Saves: ${saves}, uploads: ${uploads}`;
      };
      const listeners: [HTMLElement | undefined, () => void][] = [
        [
          save,
          () => {
            saves += 1;
            show();
          },
        ],
        [
          bold,
          () =>
            bold?.setAttribute(
              "aria-pressed",
              bold.getAttribute("aria-pressed") === "true" ? "false" : "true",
            ),
        ],
        [
          remove,
          () => {
            saves += 100;
            show();
          },
        ],
        [
          upload,
          () => {
            uploads += 1;
            uploader.setAttribute("loading", "");
            show();
          },
        ],
        [finish, () => uploader.setAttribute("loading", "false")],
      ];
      for (const [node, listener] of listeners) node?.addEventListener("click", listener);
      return () => {
        for (const [node, listener] of listeners) node?.removeEventListener("click", listener);
      };
    },
  ),
  "field-composite": fixture([
    family("Field", {}, part("label", {}, "Volume"), family("Slider", { value: [40] })),
    family("Field", {}, part("label", {}, "Due date"), family("DatePicker", {})),
    family(
      "Field",
      {},
      part("label", {}, "Role"),
      family(
        "Select",
        {},
        part("trigger", {}, part("value", { placeholder: "Pick one…" }, "Pick one…")),
        part(
          "content",
          {},
          part("item", { value: "designer" }, "Designer"),
          part("item", { value: "developer" }, "Developer"),
        ),
      ),
    ),
  ]),
  "field-control": fixture(
    family(
      "Field",
      { error: "Required" },
      part("label", {}, "Email"),
      part("control", {}, tag("input", { type: "text" })),
      part("description", {}, "Your work address."),
    ),
  ),
  "field-entry": fixture([
    family(
      "Field",
      {},
      part("label", {}, "Verification code"),
      family("InputOTP", { length: 4, pattern: "numeric" }),
    ),
    family(
      "Field",
      { error: "Choose a city from the list." },
      part("label", {}, "City"),
      family(
        "Combobox",
        {},
        part("input", {}),
        part(
          "content",
          {},
          part("item", { value: "berlin" }, "Berlin"),
          part("item", { value: "paris" }, "Paris"),
        ),
      ),
    ),
  ]),
  field: fixture(
    [
      example("Field"),
      button("Check"),
      family(
        "Field",
        { error: "Enter a valid email." },
        part("label", {}, "Email"),
        family("Input", { type: "text", value: "me@" }),
      ),
      family(
        "Field",
        { disabled: true },
        part("label", {}, "Plan"),
        family("Input", { type: "text" }),
      ),
    ],
    // The page validates its own field: "Check" gives it an error, or takes it away.
    (container) =>
      on(container, ":scope > button", "click", () => {
        const field = container.querySelector("wui-field") as HTMLElement;
        const input = field.querySelector("input") as HTMLInputElement;
        if (input.value.length < 3) field.setAttribute("error", "Use at least 3 characters.");
        else field.removeAttribute("error");
      }),
  ),
  input: fixture(
    harness(
      example("Input"),
      label("headline", "Headline"),
      family("Input", { showCount: true, id: "headline", maxLength: 20, name: "headline" }),
      label("account", "Account"),
      family("Input", {
        clearable: true,
        id: "account",
        readOnly: true,
        name: "account",
        value: "ada-42",
      }),
      label("coupon", "Coupon"),
      family("Input", { id: "coupon", disabled: true, name: "coupon", value: "SAVE10" }),
    ),
    formHarness,
  ),
  "radio-group": fixture(
    harness(
      example("RadioGroup"),
      family(
        "RadioGroup",
        { "aria-label": "Gift wrap", name: "gift" },
        part("item", { value: "yes" }, "Yes"),
        part("item", { value: "no" }, "No"),
      ),
    ),
    formHarness,
  ),
  alert: fixture(
    [example("Alert"), button("Show warning", { id: "show-warning" })],
    // The page shows the warning: an alert it adds after the button.
    (container) =>
      on(container, "#show-warning", "click", (event) => {
        if (container.querySelector("#warning")) return;
        (event.currentTarget as HTMLElement).insertAdjacentHTML(
          "afterend",
          printMarkup(
            anatomies,
            family(
              "Alert",
              { color: "warning", $host: { id: "warning" } },
              part("description", {}, "Storage almost full"),
            ),
          ).html,
        );
      }),
  ),
  chip: fixture(
    [
      example("Chip"),
      family("Chip", { $host: { id: "research" } }, "Research"),
      family(
        "Chip",
        { $host: { id: "gluten", disabled: true }, "aria-pressed": "false" },
        "Gluten-free",
      ),
      family("Chip", { $host: { id: "archived" }, disabled: true }, "Archived"),
      // The icon in the button the chip forwards to: the printer marks it for its slot there.
      family(
        "Chip",
        { $host: { id: "starred" }, "aria-pressed": "false", $slots: { icon: "★" } },
        "Starred",
      ),
      button("After"),
    ],
    // A chip is removable where the page listens for `remove`, and a button where it listens for
    // `click`: the page removes the one, and keeps the filter's pressed state on the other.
    (container) => {
      const byId = (id: string) => container.querySelector(`#${id}`) as HTMLElement;
      const removable = ["design", "research", "archived"].map(byId);
      const filters = ["vegan", "gluten", "starred"].map(byId);
      const remove = (event: Event) => (event.currentTarget as Element).remove();
      const toggle = (event: Event) => {
        const pressed = (event.currentTarget as Element).querySelector("button");
        if (!pressed || pressed.disabled) return;
        const now = pressed.getAttribute("aria-pressed") === "true";
        pressed.setAttribute("aria-pressed", String(!now));
      };
      for (const chip of removable) chip.addEventListener("remove", remove);
      for (const chip of filters) chip.addEventListener("click", toggle);
      return () => {
        for (const chip of removable) chip.removeEventListener("remove", remove);
        for (const chip of filters) chip.removeEventListener("click", toggle);
      };
    },
  ),
  "text-native-attributes": fixture(
    harness(
      example("Input"),
      family("Input", { "aria-label": "Zip", maxLength: 5, readOnly: true, value: "12345" }),
      family("Textarea", { "aria-label": "Bio", maxLength: 40 }),
    ),
  ),
  textarea: fixture(
    harness(
      example("Textarea"),
      label("notes", "Notes"),
      family("Textarea", { value: "Fixed", id: "notes", name: "notes", readOnly: true }),
      label("archive", "Archive"),
      family("Textarea", { id: "archive", name: "archive", disabled: true }),
    ),
    formHarness,
  ),
  "toggle-group": fixture(
    harness(
      example("ToggleGroup"),
      family(
        "ToggleGroup",
        { type: "multiple", label: "Formatting", name: "format" },
        part("item", { value: "bold" }, "Bold"),
        part("item", { value: "italic" }, "Italic"),
        part("item", { value: "underline" }, "Underline"),
      ),
    ),
    formHarness,
  ),
  rating: fixture(
    harness(
      example("Rating"),
      family("Rating", { label: "Service", readOnly: true, value: 4 }),
      family("Rating", { label: "Value", disabled: true, value: 2 }),
    ),
    formHarness,
  ),
  slider: fixture(
    harness(
      example("Slider"),
      family("Slider", {
        label: "Price",
        min: 0,
        max: 1000,
        step: 10,
        value: [200, 800],
        formatValueText: (value: number) => `$${value}`,
        name: "price",
        $host: { id: "price" },
      }),
      family("Slider", { label: "Treble", orientation: "vertical", min: -12, max: 12, value: [0] }),
      family("Slider", { label: "Brightness", value: [50], disabled: true }),
    ),
    formHarness,
  ),
  splitter: fixture([button("Before"), example("Splitter"), button("After")]),
  "splitter-vertical": fixture([
    family(
      "Splitter",
      { orientation: "vertical" },
      part("panel", { defaultSize: 60, minSize: 10, maxSize: 90 }, "Editor pane"),
      part("panel", { minSize: 10, maxSize: 90 }, "Terminal pane"),
    ),
    button("After"),
  ]),
  pagination: fixture(
    [example("Pagination"), button("After")],
    // The page holds the page size: a new one starts again on page 1, of fewer or more pages.
    (container) =>
      on(container, "wui-pagination", "page-size-change", (event) => {
        const pagination = event.currentTarget as HTMLElement & Record<string, unknown>;
        const size = (event as CustomEvent<number>).detail;
        pagination.pageSize = size;
        pagination.totalPages = Math.ceil(95 / size);
        pagination.page = 1;
      }),
  ),
  /* Fields: number, code and file fields, and a form that validates them. */
  "input-number": fixture(harness(example("InputNumber")), formHarness),
  "input-affixes": fixture(
    family("Input", { "aria-label": "Price", $slots: { prefix: "$", suffix: "USD" } }),
  ),
  // The names on the elements themselves, as a consumer writes them: no `<input>` written inside.
  "named-on-the-component": fixture([
    tag("wui-input", { "aria-label": "Email" }),
    tag("span", { id: "named-city" }, "Home city"),
    tag("span", { id: "named-hint" }, "As on your passport."),
    tag("wui-input", { "aria-labelledby": "named-city", "aria-describedby": "named-hint" }),
    tag("wui-textarea", { "aria-label": "Bio" }),
    tag("wui-search-input", { "aria-label": "Find" }),
    tag("wui-checkbox", { label: "Newsletter", "aria-label": "Subscribe to the newsletter" }),
    tag("wui-switch", { label: "Wi-Fi", "aria-label": "Wi-Fi on this device" }),
    tag("wui-button", { "aria-label": "Close" }),
  ]),
  "named-on-a-composite": fixture([
    family("Slider", { "aria-label": "Volume", value: 40 }),
    family("Slider", { "aria-label": "Price", value: [20, 80] }),
    family("FileUpload", { "aria-label": "Receipts" }),
  ]),
  "input-number-affixes": fixture(
    family("InputNumber", {
      "aria-label": "Price",
      locale: "en",
      $slots: { prefix: "$", suffix: "USD" },
    }),
  ),
  "input-number-disabled": fixture(
    family("InputNumber", { "aria-label": "Guests", disabled: true, min: 1, max: 10, value: 3 }),
  ),
  "input-otp": fixture(harness(example("InputOTP")), formHarness),
  "input-otp-replaced-handler": fixture(
    [
      family("InputOTP", { "aria-label": "PIN", length: 4, pattern: "numeric" }),
      button("Replace handler", { id: "replace-handler" }),
      tag("ul", { "aria-label": "Completed" }),
    ],
    replacedHandler("wui-input-otp", "onComplete", "Completed"),
  ),
  "input-otp-disabled": fixture(
    family("InputOTP", {
      "aria-label": "PIN",
      length: 4,
      pattern: "numeric",
      value: "12",
      disabled: true,
    }),
  ),
  "file-upload": fixture(harness(example("FileUpload")), formHarness),
  "file-upload-disabled": fixture(family("FileUpload", { label: "Attachments", disabled: true })),
  "form-validation": fixture(
    [example("Form"), status("Not sent", "Result")],
    // A valid submit sends the values: the page names them.
    (container) => {
      const form = container.querySelector("wui-form") as HTMLElement & {
        onValidSubmit?: (values: Record<string, unknown>) => void;
      };
      const shown = container.querySelector('[aria-label="Result"]') as HTMLElement;
      form.onValidSubmit = (values) => {
        shown.textContent = `Sent: ${Object.entries(values)
          .map(([name, value]) => `${name}=${String(value)}`)
          .join(", ")}`;
      };
      return () => {
        form.onValidSubmit = undefined;
      };
    },
  ),
  /* Collections: autocomplete, multi-select, command palette, transfer. */
  autocomplete: fixture(
    [
      harness(
        example("AutoComplete"),
        family("AutoComplete", {
          label: "Vegetable",
          name: "vegetable",
          disabled: true,
          options: options(["Carrot", "Leek"]),
          $host: { id: "vegetable" },
        }),
      ),
      button("Elsewhere"),
    ],
    formHarness,
  ),
  "autocomplete-loading": fixture(
    family("AutoComplete", { label: "City", options: [], loading: true, $host: { id: "city" } }),
  ),
  "multi-select": fixture([harness(example("MultiSelect")), button("Elsewhere")], formHarness),
  "multi-select-all": fixture([
    family("MultiSelect", {
      label: "Toppings",
      options: TOPPINGS,
      selectAll: true,
      $host: { id: "toppings" },
    }),
    family("MultiSelect", {
      label: "Sauces",
      disabled: true,
      value: ["tomato"],
      options: options(["Tomato", "Pesto"]),
      $host: { id: "sauces" },
    }),
    button("Elsewhere"),
  ]),
  "multi-select-max": fixture(
    family("MultiSelect", {
      label: "Toppings",
      options: TOPPINGS,
      max: 2,
      $host: { id: "toppings" },
    }),
  ),
  "multi-select-loading": fixture(
    family("MultiSelect", {
      label: "Toppings",
      options: TOPPINGS,
      loading: true,
      $host: { id: "toppings" },
    }),
  ),
  "command-palette": commandPalette(false),
  "command-palette-loading": commandPalette(true),
  "command-palette-late": commandPalette(false, true),
  transfer: fixture(example("Transfer")),
  /* Pickers: calendar, date picker, color picker. */
  calendar: fixture([example("Calendar"), button("After")]),
  "calendar-dropdowns": fixture(
    family("Calendar", {
      label: "Delivery date",
      value: march(14),
      monthChoice: true,
      yearRange: [2020, 2030],
      $host: { id: "delivery" },
    }),
  ),
  "calendar-bounded": fixture(
    family("Calendar", {
      label: "Delivery date",
      value: march(10),
      min: march(10),
      max: march(20),
      $host: { id: "delivery" },
    }),
  ),
  "calendar-disabled": fixture([
    button("Before"),
    family("Calendar", {
      label: "Delivery date",
      value: march(14),
      disabled: true,
      $host: { id: "delivery" },
    }),
    button("After"),
  ]),
  "calendar-range": fixture(
    family("Calendar", {
      label: "Stay",
      mode: "range",
      range: [march(10), march(12)],
      $host: { id: "stay" },
    }),
    // The page holds the span: it takes each one a user picks.
    (container) => {
      const calendar = container.querySelector("wui-calendar") as HTMLElement & {
        range?: unknown;
        onRangeChange?: (range: readonly [Date, Date]) => void;
      };
      calendar.onRangeChange = (range) => {
        calendar.range = range;
      };
      return () => {
        calendar.onRangeChange = undefined;
      };
    },
  ),
  "date-picker": fixture(
    [
      harness(example("DatePicker")),
      family("DatePicker", { label: "Start date", disabled: true }),
      button("Elsewhere"),
    ],
    formHarness,
  ),
  "date-picker-field": fixture(
    [
      harness(
        family("DatePicker", {
          variant: "input",
          label: "Due date",
          name: "due",
          value: march(14),
          min: march(1),
          max: march(31),
          $host: { id: "due" },
        }),
      ),
      button("Elsewhere"),
    ],
    formHarness,
  ),
  "date-picker-in-dialog": fixture(
    family(
      "Dialog",
      {},
      part("trigger", {}, "Plan trip"),
      part(
        "content",
        {},
        part("title", {}, "Plan trip"),
        family("DatePicker", { label: "Departure", value: march(14), $host: { id: "departure" } }),
        part("close", {}, "Close"),
      ),
    ),
  ),
  "color-picker": fixture([example("ColorPicker"), button("After")]),
  "color-picker-disabled": fixture([
    button("Before"),
    family("ColorPicker", {
      variant: "inline",
      label: "Accent",
      value: "#ff0000",
      swatches: ["#ff0000", "#00ff00", "#0000ff"],
      showFormatToggle: true,
      showAlpha: true,
      disabled: true,
    }),
    button("After"),
  ]),
  /* AI activity: tool calls, reasoning, citations, confirmations, tasks, usage, feedback. */
  "ai-citations": fixture(example("Citations")),
  "ai-confirmation": confirmationFixture(),
  "ai-confirmation-focus": confirmationFixture({ more: { focusOnAppear: true } }),
  "ai-confirmation-destructive": confirmationFixture({
    title: "Delete 3 files",
    description: "From the project folder.",
    more: { destructive: true, focusOnAppear: true, initialFocus: "approve" },
  }),
  "ai-confirmation-streaming": confirmationFixture({ streamingFirst: true }),
  "ai-confirmation-dialog": confirmationFixture({ more: { presentation: "dialog" } }),
  "ai-message-feedback": fixture([example("MessageFeedback"), button("After")]),
  "ai-tool-call": fixture(
    [example("ToolCall"), button("Fail tool", { id: "fail-tool" })],
    // The page fails the call.
    (container) =>
      on(container, "#fail-tool", "click", () => {
        const call = container.querySelector("wui-tool-call") as HTMLElement;
        call.setAttribute("status", "failed");
        call.setAttribute("error", "Service unavailable");
      }),
  ),
  "ai-tool-call-approval": fixture(
    family(
      "ToolCall",
      {
        name: "delete_files",
        title: "Delete files",
        status: "awaiting-approval",
        input: { count: 3 },
        $host: { id: "delete" },
      },
      part("approval", {}, family("Confirmation", { title: "Delete 3 files?", status: "pending" })),
    ),
  ),
  "ai-tool-call-long": fixture(
    family("ToolCall", {
      name: "read_log",
      title: "Read log",
      status: "succeeded",
      open: true,
      maxChars: 100,
      output: "x".repeat(500),
      $host: { id: "log" },
    }),
  ),
  "ai-task-list": fixture(
    [
      example("TaskList"),
      button("Fail tests", { id: "fail-tests" }),
      button("Finish plan", { id: "finish-plan" }),
    ],
    // The page moves the plan on.
    (container) => {
      const list = container.querySelector("wui-task-list") as HTMLElement & {
        tasks: readonly Task[];
      };
      return both(
        () =>
          on(container, "#fail-tests", "click", () => {
            list.tasks = mapTasks(list.tasks, (task) =>
              task.id === "tests" ? { ...task, status: "failed" } : task,
            );
          }),
        () =>
          on(container, "#finish-plan", "click", () => {
            list.tasks = mapTasks(list.tasks, (task) =>
              task.status === "failed" ? task : { ...task, status: "done" },
            );
          }),
      )(container);
    },
  ),
  "ai-response-error": fixture(
    tag("article", { "aria-label": "Assistant message", tabindex: "-1" }, example("ResponseError")),
    // A retry: retrying for a second, then the answer in place of the error.
    (container) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const undo = on(container, "wui-response-error", "retry", (event) => {
        const error = event.currentTarget as HTMLElement;
        error.setAttribute("retrying", "");
        timer = setTimeout(() => {
          const answer = document.createElement("p");
          answer.textContent = "Recovered answer.";
          error.replaceWith(answer);
        }, 1000);
      });
      return () => {
        undo();
        clearTimeout(timer);
      };
    },
  ),
  "ai-reasoning": fixture(
    [example("Reasoning"), button("Finish thinking", { id: "finish-thinking" })],
    // The page ends the thinking: done, after 12 seconds, with its last words.
    (container) =>
      on(container, "#finish-thinking", "click", () => {
        const reasoning = container.querySelector("wui-reasoning") as HTMLElement;
        reasoning.removeAttribute("streaming");
        reasoning.setAttribute("duration", "12000");
        const words = reasoning.querySelector('[data-part="content"] p') as HTMLElement;
        words.textContent = "Considering the options. Settled on one.";
      }),
  ),
  "ai-usage-meter": fixture(
    [example("UsageMeter"), button("Use more", { id: "use-more" })],
    (container) =>
      on(container, "#use-more", "click", () =>
        container.querySelector("wui-usage-meter")?.setAttribute("used", "170000"),
      ),
  ),
  "ai-source-card": fixture(
    [
      example("SourceCard"),
      family("SourceCard", {
        source: { type: "source", sourceId: "plan", title: "Release plan", kind: "artifact" },
        $host: { id: "plan" },
      }),
      tag("div", { role: "status" }),
    ],
    // Opening the artifact: the page says so.
    (container) =>
      on(container, "#plan", "open", () => {
        (container.querySelector('[role="status"]') as HTMLElement).textContent =
          "Opened: Release plan";
      }),
  ),
  "ai-working-status": fixture(
    [example("WorkingStatus"), button("Next step", { id: "next-step" })],
    (container) =>
      on(container, "#next-step", "click", () =>
        container.querySelector("wui-working-status")?.setAttribute("label", "Running tests"),
      ),
  ),
  /* AI conversation: message lists, messages, streaming text, code. */
  "ai-message-list": fixture(
    [
      button("Before"),
      tag(
        "div",
        { style: "display: flex; flex-direction: column; block-size: 10rem" },
        family(
          "MessageList",
          { count: 4, moreHistory: true },
          [
            { id: "m3", role: "user", text: "How do I sort a list?" },
            { id: "m4", role: "assistant", text: "Use sorted()." },
            { id: "m5", role: "user", text: "And in place?" },
            { id: "m6", role: "assistant", text: "Call list.sort()." },
          ].map((turn, index) => message(turn as Turn, index)),
        ),
      ),
      tag("textarea", { "aria-label": "Prompt" }),
      button("Add reply", { id: "add-reply" }),
    ],
    // Earlier turns load a second after the list asks for them; a reply comes at the end.
    (container) => {
      const list = container.querySelector("wui-message-list") as HTMLElement;
      const content = list.querySelector('[data-part="content"]') as HTMLElement;
      let count = 4;
      let replies = 0;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const undo = [
        on(container, "wui-message-list", "loadHistory", () => {
          list.setAttribute("loading-history", "");
          timer = setTimeout(() => {
            content.insertAdjacentHTML(
              "afterbegin",
              printMarkup(
                anatomies,
                [
                  { id: "m1", role: "user", text: "Hello" },
                  { id: "m2", role: "assistant", text: "Hi! How can I help?" },
                ].map((turn, index) => message(turn as Turn, index)),
              ).html,
            );
            // Each message's place moves down by the two loaded above it.
            for (const [index, each] of Array.from(
              content.querySelectorAll("wui-message"),
            ).entries())
              each.setAttribute("index", String(index));
            count += 2;
            list.setAttribute("count", String(count));
            list.removeAttribute("loading-history");
            list.removeAttribute("more-history");
          }, 1000);
        }),
        on(container, "#add-reply", "click", () => {
          replies += 1;
          content.insertAdjacentHTML(
            "beforeend",
            printMarkup(
              anatomies,
              message({ id: `reply-${replies}`, role: "assistant", text: "Another reply" }, count),
            ).html,
          );
          count += 1;
          list.setAttribute("count", String(count));
        }),
      ];
      return () => {
        for (const each of undo) each();
        clearTimeout(timer);
      };
    },
  ),
  "ai-conversation": conversation(),
  "ai-conversation-sentences": conversation("sentences"),
  "ai-conversation-complete": conversation("complete"),
  "ai-streaming-text": fixture([
    family("StreamingText", { streaming: true, text: "Run this:\n\n```py\nprint('hi')" }),
    family("StreamingText", { streaming: true, text: "Read [the guide](https://exa" }),
    family("StreamingText", { text: "Do not [click me](javascript:alert(1))" }),
    example("StreamingText"),
    family("StreamingText", { text: "<b>bold</b> and <script>alert(1)</script>" }),
    family("StreamingText", { text: "![A chart](https://example.com/chart.png)" }),
    family("StreamingText", { text: "# Title\n\nBody" }),
    family("StreamingText", { markdown: "false", text: "**not bold**\n# not a heading" }),
  ]),
  "ai-code-block": fixture(
    family("CodeBlock", {
      language: "typescript",
      code: `const greeting = "hello";\nconsole.log(${JSON.stringify("x".repeat(600))});`,
      copyText: () => {},
      $host: { id: "code" },
    }),
    // A test DOM lays nothing out: the code is made wider than its box, as a page would.
    (container) => {
      const code = container.querySelector("wui-code-block pre") as HTMLElement;
      Object.defineProperty(code, "scrollWidth", { configurable: true, value: 900 });
      Object.defineProperty(code, "clientWidth", { configurable: true, value: 400 });
      container.querySelector("wui-code-block")?.setAttribute("data-laid-out", "");
      return () => {};
    },
  ),
  /* AI prompt: input, suggestions, triggers, attachments. */
  "ai-prompt": prompt(),
  // Markup alone: no onSubmit is set, and it sends as a form without a handler does.
  "ai-prompt-unhandled": fixture(
    family("PromptInput", {}, part("textarea"), [], part("toolbar", {}, part("submit"))),
  ),
  "ai-prompt-replaced-handler": fixture(
    [
      family("PromptInput", {}, part("textarea"), [], part("toolbar", {}, part("submit"))),
      button("Replace handler", { id: "replace-handler" }),
      SENT,
    ],
    replacedHandler("wui-prompt-input", "onSubmit", "Sent"),
  ),
  "ai-prompt-suggestions": prompt(example("PromptSuggestions")),
  "ai-prompt-suggestions-send": prompt(
    family("PromptSuggestions", {
      action: "send",
      items: [
        { value: "plan", label: "Plan a trip" },
        { value: "explain", label: "Explain a concept" },
      ],
      $host: { id: "suggestions" },
    }),
  ),
  "ai-prompt-trigger": fixture([example("PromptTrigger"), SENT], sending),
  "ai-prompt-attachments": fixture(
    [example("PromptAttachments"), button("Fail uploads", { id: "fail-uploads" }), SENT],
    // The page uploads what is accepted, retries what failed, and fails what is uploading.
    (container) => {
      const box = container.querySelector("wui-prompt-attachments") as HTMLElement & {
        attachments: readonly Attachment[];
      };
      const change = (each: (attachment: Attachment) => Attachment) => {
        box.attachments = box.attachments.map(each);
      };
      return both(
        sending,
        (page) =>
          on(page, "wui-prompt-attachments", "filesAccepted", (event) => {
            const ids = new Set(
              ((event as CustomEvent<readonly Attachment[]>).detail ?? []).map((each) => each.id),
            );
            change((each) => (ids.has(each.id) ? uploading(each) : each));
          }),
        (page) =>
          on(page, "wui-prompt-attachments", "retry", (event) => {
            const id = (event as CustomEvent<string>).detail;
            change((each) => (each.id === id ? uploading(each) : each));
          }),
        (page) =>
          on(page, "#fail-uploads", "click", () =>
            change((each) =>
              each.status === "uploading"
                ? { ...each, status: "error", error: "Network lost" }
                : each,
            ),
          ),
      )(container);
    },
  ),
  /* Upgraded only: families no scenario names. */
  "avatar-group": fixture(example("AvatarGroup")),
  "tooltip-provider": fixture(example("TooltipProvider")),
  // A toast a page writes itself, where a toaster would make it.
  "toast-written": fixture(example("Toast")),
  /* Display: the components with no behavior of their own. */
  "scroll-area": fixture(
    family(
      "ScrollArea",
      { axis: "x", label: "Seasons" },
      tag("a", { href: "#spring" }, "Spring"),
      tag("a", { href: "#summer" }, "Summer"),
    ),
  ),
  "app-shell": fixture(
    family(
      "AppShell",
      {},
      part(
        "nav",
        {},
        part("navItem", { label: "Home", href: "#home", current: true }),
        part("navItem", { label: "Music", href: "#music" }),
      ),
      part("bar", {}, tag("strong", {}, "Harbour Radio")),
      part("main", {}, tag("p", {}, "Low water is at ten.")),
    ),
  ),
  "app-shell-notice": fixture([button("Before"), example("AppShellNotice")]),
  collapse: fixture([
    family("Collapse", { open: true }, button("Shown")),
    family("Collapse", {}, button("Hidden")),
    button("After"),
  ]),
  "comment-thread": fixture(
    family(
      "ScrollArea",
      { label: "Comments", maxHeight: "20rem" },
      family("CommentThread", {
        comments: [
          {
            id: "1",
            author: "Mara",
            text: "It froze in one night.",
            replies: [{ id: "2", author: "Jon", text: "As it did in 1963." }],
          },
          { id: "3", author: "Ines", text: "Is the ferry running?" },
        ],
        $host: { id: "comments" },
      }),
    ),
  ),
  "feed-card": fixture([
    family("FeedCard", {
      href: "#harbour",
      title: "The harbour freezes over",
      author: "Mara Holt",
      time: "2 hours ago",
      text: "The first boats are stuck.",
      facts: "128 points",
    }),
    button("After"),
  ]),
  "hero-card": fixture(
    family("HeroCard", {
      title: "Harbour lights",
      description: "The harbour master finds a map.",
      progress: 0.4,
      progressLabel: "12 minutes left",
      tint: "teal",
    }),
  ),
  "icon-tile": fixture([example("IconTile"), button("After")]),
  image: fixture(
    family("Image", {
      src: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
      alt: "A lake at dusk",
      ratio: "16 / 9",
    }),
  ),
  list: fixture([
    family(
      "List",
      { label: "Recent" },
      family("ListItem", { href: "#lights", title: "Harbour lights" }),
      family("ListItem", { href: "#tides", title: "Tide tables", current: true }),
      family("ListItem", { href: "#charts", title: "Sea charts" }),
    ),
    button("After"),
  ]),
  "list-group": fixture(
    family(
      "ListGroup",
      { label: "Playback" },
      family("ListItem", { href: "#quality", title: "Quality" }),
      family("ListItem", { href: "#speed", title: "Speed" }),
    ),
  ),
  lyrics: fixture(
    family("Lyrics", {
      lines: [
        { text: "Low water", at: 0 },
        { text: "Only the lamps move", at: 4 },
      ],
      position: 5,
      $host: { id: "lyrics" },
    }),
  ),
  "media-bar": fixture(
    family(
      "MediaBar",
      { title: "Low water", description: "The Lamps", position: 30, duration: 180 },
      button("Play"),
    ),
  ),
  "media-viewer": fixture(
    family("MediaViewer", {
      items: [
        {
          id: "1",
          src: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
          alt: "The harbour at dawn",
          ratio: 1.5,
        },
        {
          id: "2",
          src: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
          alt: "Boats in the ice",
          ratio: 0.8,
        },
      ],
      $host: { id: "pictures" },
    }),
  ),
  "paged-text": fixture(
    family("PagedText", {
      label: "Harbour lights",
      chapters: [
        {
          id: "1",
          title: "Fog",
          blocks: [
            { id: "1-1", text: "It froze in one night." },
            { id: "1-2", text: "Nobody had seen that since 1963." },
          ],
        },
      ],
      $host: { id: "book" },
    }),
  ),
  "playing-mark": fixture([example("PlayingMark"), button("After")]),
  "poster-card": fixture([example("PosterCard"), button("After")]),
  prose: fixture(
    family(
      "Prose",
      { size: "lg" },
      tag("h2", {}, "Low water"),
      tag("p", {}, "By ten the last boat is in."),
    ),
  ),
  "reader-progress": fixture(example("ReaderProgress")),
  shelf: fixture(example("Shelf")),
  sparkline: fixture(example("Sparkline")),
  "time-picker": fixture([example("TimePicker"), button("After")]),
  "virtual-list": fixture(example("VirtualList")),
  card: fixture([example("Card"), button("After")]),
  // Elements' card is its own element, never a link: the card's classes go on the page's own link.
  "card-link": fixture([
    tag(
      "a",
      {
        href: "#account",
        class: "wui-card wui-card--outlined",
        "data-wui-component": "card",
        "data-part": "root",
        "data-variant": "outlined",
      },
      tag("div", { class: "wui-card__header" }, "Account"),
      tag("div", { class: "wui-card__content" }, "Profile, password, and sessions"),
    ),
    button("After"),
  ]),
  layout: fixture([
    family(
      "Container",
      { maxWidth: "40rem" },
      family(
        "Stack",
        { direction: "column", gap: 4 },
        example("Heading"),
        example("Divider"),
        example("Grid"),
        example("AspectRatio"),
      ),
      example("Stack"),
    ),
    button("After"),
  ]),
  "grid-layout": fixture([
    family(
      "Grid",
      { columns: 3 },
      tag("span", {}, "E1"),
      tag("span", {}, "E2"),
      tag("span", {}, "E3"),
    ),
    family("Grid", { rows: 2 }, tag("span", {}, "F1"), tag("span", {}, "F2")),
    family(
      "Grid",
      { columns: 2, templateColumns: "1fr 3fr" },
      tag("span", {}, "T1"),
      tag("span", {}, "T2"),
    ),
    family(
      "Grid",
      { rows: 2, autoFlow: "column" },
      tag("span", {}, "O1"),
      tag("span", {}, "O2"),
      tag("span", {}, "O3"),
    ),
    family(
      "Grid",
      { columns: 2, gap: 4, rowGap: 1 },
      tag("span", {}, "P1"),
      tag("span", {}, "P2"),
      tag("span", {}, "P3"),
    ),
    family("Grid", { columns: 2, gap: 0.5 }, tag("span", {}, "Q1"), tag("span", {}, "Q2")),
    family("Grid", { columns: 2, columnGap: 1.5 }, tag("span", {}, "U1"), tag("span", {}, "U2")),
    family(
      "Grid",
      { columns: 2, autoRows: "60px", justifyItems: "center", alignItems: "end" },
      tag("span", {}, "C1"),
      family("GridItem", { justifySelf: "start", alignSelf: "start" }, "C2"),
    ),
    family(
      "Grid",
      {
        templateColumns: "50px 50px",
        templateRows: "20px",
        justifyContent: "end",
        alignContent: "center",
      },
      tag("span", {}, "D1"),
      tag("span", {}, "D2"),
    ),
    family(
      "Grid",
      { columns: 3, autoRows: "30px" },
      family("GridItem", { columnSpan: 2 }, "S1"),
      tag("span", {}, "S2"),
      family("GridItem", { rowSpan: 2 }, "S3"),
      family("GridItem", { column: "1 / -1" }, "L1"),
      family("GridItem", { column: "2", columnSpan: 2 }, "M1"),
    ),
    family(
      "Grid",
      { columns: 2, templateAreas: '"head head" "side main"' },
      family("GridItem", { area: "main" }, "N1"),
      family("GridItem", { area: "head" }, "N2"),
    ),
    tag("div", {}, "Before ", family("Grid", { inline: true }, tag("span", {}, "I1")), " after"),
  ]),
  "stack-layout": fixture([
    family(
      "Stack",
      { direction: "row", justifyContent: "space-between" },
      tag("span", {}, "J1"),
      tag("span", {}, "J2"),
      tag("span", {}, "J3"),
    ),
    family("Stack", { direction: "row-reverse" }, tag("span", {}, "R1"), tag("span", {}, "R2")),
    family(
      "Stack",
      { direction: "row", wrap: "wrap", gap: 4, rowGap: 1 },
      tag("span", {}, "W1"),
      tag("span", {}, "W2"),
      tag("span", {}, "W3"),
    ),
    family("Stack", { direction: "row", gap: 0.5 }, tag("span", {}, "H1"), tag("span", {}, "H2")),
    family(
      "Stack",
      { direction: "row", columnGap: 1.5 },
      tag("span", {}, "V1"),
      tag("span", {}, "V2"),
    ),
    family(
      "Stack",
      { direction: "row", alignItems: "center" },
      tag("span", {}, "C1"),
      tag("span", {}, "C2"),
      family("StackItem", { alignSelf: "end" }, "C3"),
    ),
    family(
      "Stack",
      { direction: "row", wrap: "wrap", alignContent: "end" },
      tag("span", {}, "A1"),
      tag("span", {}, "A2"),
    ),
    family(
      "Stack",
      { direction: "row" },
      family("StackItem", { grow: 1 }, "G1"),
      family("StackItem", { basis: 24 }, "B1"),
    ),
    family(
      "Stack",
      { direction: "row" },
      family("StackItem", { basis: 24, shrink: 0 }, "K1"),
      family("StackItem", { basis: 24 }, "K2"),
    ),
    tag(
      "div",
      {},
      "Before ",
      family("Stack", { direction: "row", inline: true }, tag("span", {}, "I1")),
      " after",
    ),
  ]),
  "code-forms": fixture([
    tag("p", {}, "Run ", family("Code", {}, "npm install"), " first."),
    family("Code", { inline: false }, "pnpm add @weiui/core\npnpm build"),
    button("After"),
  ]),
  typography: fixture([
    family("Heading", { level: 1 }, "Release notes"),
    example("Text"),
    example("Badge"),
    example("Code"),
    example("Kbd"),
    example("Label"),
    family("Link", { href: "#docs" }, "Docs ", example("VisuallyHidden")),
  ]),
  "kbd-shortcut": fixture(family("Kbd", { shortcut: "mod+s" }, "Save")),
  status: fixture([
    example("Spinner"),
    family("Spinner", { label: "Saving" }),
    example("ProgressBar"),
    family("ProgressBar", { indeterminate: true, label: "Sync" }),
    example("Skeleton"),
    family("Skeleton", { visible: "false" }, "Loaded"),
    example("EmptyState"),
  ]),
  timeline: fixture(example("Timeline")),
  "search-input": fixture([example("SearchInput"), button("After")]),
  portal: fixture([
    tag(
      "section",
      { "aria-label": "Origin" },
      example("Portal"),
      family("Portal", { to: "#portal-target" }, tag("p", {}, "In target")),
      family("Portal", { disabled: true }, tag("p", {}, "In place")),
    ),
    tag("section", { "aria-label": "Target", id: "portal-target" }),
  ]),
  /* Actions: buttons, links and the navigation built of them. */
  "button-group": fixture([example("ButtonGroup"), button("After")]),
  link: fixture(
    [example("Link"), status("none", "Followed")],
    // The page notes the link followed.
    (container) =>
      on(container, "a", "click", (event) => {
        event.preventDefault();
        const shown = container.querySelector('[aria-label="Followed"]') as HTMLElement;
        shown.textContent = (event.currentTarget as HTMLElement).textContent ?? "";
      }),
  ),
  breadcrumb: fixture(example("Breadcrumb")),
  "breadcrumb-collapsed": fixture(
    family(
      "Breadcrumb",
      { maxItems: 3 },
      ["Home", "Products", "Computers", "Laptops"].map((page) => [
        part("item", {}, family("Link", { href: `#${page.toLowerCase()}` }, page)),
        part("separator"),
      ]),
      part("item", { active: true }, "Ultrabook"),
    ),
  ),
  "bottom-nav": fixture(example("BottomNav")),
  "app-bar": fixture(
    example("AppBar"),
    // The page holds the current page: an app bar is HTML, with no element to hold it.
    (container) =>
      on(container, "nav", "click", (event) => {
        const chosen = (event.target as Element).closest("button");
        if (chosen === null) return;
        for (const link of container.querySelectorAll("nav button")) {
          link.toggleAttribute("data-active", link === chosen);
          if (link === chosen) link.setAttribute("aria-current", "page");
          else link.removeAttribute("aria-current");
        }
      }),
  ),
  /* Navigation, messages and the overlays built on them. */
  drawer: fixture([example("Drawer"), button("After")]),
  "drawer-open-initially": fixture([
    family(
      "Drawer",
      { defaultOpen: true },
      part("trigger", {}, "Filters"),
      part(
        "content",
        { "aria-label": "Filters" },
        tag("label", {}, "Search ", tag("input", { type: "text", name: "search" })),
        part("close", {}, "Close"),
      ),
    ),
    button("After"),
  ]),
  sidebar: fixture(
    example("Sidebar"),
    // The page holds the current page: the item chosen is the only one active.
    (container) =>
      on(container, "wui-sidebar", "click", (event) => {
        const chosen = (event.target as Element).closest('[data-part="item"]');
        if (chosen === null) return;
        for (const item of container.querySelectorAll('[data-part="item"]'))
          item.toggleAttribute("data-active", item === chosen);
      }),
  ),
  "speed-dial": speedDial("click"),
  "speed-dial-hover": speedDial("hover"),
  stepper: fixture(
    [example("Step"), button("After")],
    // The page holds the current step: it takes each step a user picks.
    (container) =>
      on(container, "wui-step", "active-step-change", (event) => {
        (event.currentTarget as HTMLElement).setAttribute(
          "active-step",
          String((event as CustomEvent<number>).detail),
        );
      }),
  ),
  "stepper-static": fixture([example("Step"), button("After")]),
  toast: fixture(
    [
      button("Save", { id: "save" }),
      button("Delete", { id: "delete" }),
      button("Archive", { id: "archive" }),
      status("Undo: not pressed"),
      example("Toaster"),
    ],
    // The page shows its toasts through Core's queue, and takes them away when it goes.
    (container) => {
      const shown = container.querySelector('[role="status"]') as HTMLElement;
      const undo = [
        on(container, "#save", "click", () =>
          toast("Saved", { description: "Your changes are stored.", duration: 5000 }),
        ),
        on(container, "#delete", "click", () =>
          toast.destructive("Delete failed", { duration: 5000 }),
        ),
        on(container, "#archive", "click", () =>
          toast("Archived", {
            duration: 5000,
            action: {
              label: "Undo",
              onClick: () => {
                shown.textContent = "Undo: pressed";
              },
            },
          }),
        ),
      ];
      return () => {
        for (const each of undo) each();
        toast.dismiss();
      };
    },
  ),
  "tree-view": fixture([example("TreeView"), button("After")]),
  "tree-view-multiple": fixture([
    family("TreeView", {
      label: "Files",
      nodes: FILES,
      selectionMode: "multiple",
      $host: { id: "files" },
    }),
    button("After"),
  ]),
  "tree-view-checkboxes": fixture([
    family("TreeView", {
      label: "Files",
      nodes: FILES,
      selectionMode: "multiple",
      checkboxes: true,
      $host: { id: "files" },
    }),
    button("After"),
  ]),
  "tree-view-lazy": fixture(
    family("TreeView", {
      label: "Files",
      nodes: [
        { id: "archive", label: "Archive", hasChildren: true },
        { id: "music", label: "Music" },
      ],
      // The page loads a branch's items.
      loadChildren: async () => [
        { id: "2019", label: "2019" },
        { id: "2020", label: "2020" },
      ],
      $host: { id: "files" },
    }),
  ),
} satisfies Partial<
  Record<FixtureName | "avatar-group" | "tooltip-provider" | "toast-written", ElementsFixture>
>;

/** The fixtures by name, as mounted. */
export const elementsFixtures: Record<keyof typeof written, ElementsFixture> = written;
