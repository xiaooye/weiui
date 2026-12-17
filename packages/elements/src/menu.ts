import type { CollectionItem } from "@weiui/core";
import {
  createMenuController,
  type MenuController,
  type MenuItemType,
} from "@weiui/core/controllers";
import { define, isMarkedDisabled, textOf, WuiElement } from "./internal/element.js";

/** The events `<wui-menu>` and its items dispatch. */
export interface WuiMenuEventMap extends HTMLElementEventMap {
  /** Whether the menu is now open. */
  "open-change": CustomEvent<boolean>;
  /** An item was chosen: its `data-value`, or its text. Dispatched on the item; it bubbles. */
  select: CustomEvent<string>;
  /** A checkbox or radio item's new checked state. Dispatched on the item; it bubbles. */
  "checked-change": CustomEvent<boolean>;
}

const TYPES: readonly MenuItemType[] = ["item", "checkbox", "radio"];

/**
 * `<wui-menu>`: a menu button (`data-part="trigger"`) and its menu (`data-part="content"`) of
 * items (`data-part="item"`, `data-type="checkbox"` or `"radio"` for checkable ones, starting
 * checked with `data-checked`), separators (`data-part="separator"`) and labels
 * (`data-part="label"`). Without JavaScript the items show as a list after the button.
 */
export class WuiMenuElement extends WuiElement<WuiMenuEventMap> {
  static readonly observedAttributes = ["open"];
  protected readonly component = "menu";
  #controller: MenuController | undefined;
  #items: HTMLElement[] = [];
  /** Each checkable item's state, from its `data-checked` when first seen. */
  readonly #checked = new WeakMap<Element, boolean>();
  #shown: boolean | undefined;
  #outside = false;

  /** Whether the menu is open. Set it to open or close it. */
  get open(): boolean {
    return this.#controller?.isOpen() ?? this.hasAttribute("open");
  }
  set open(open: boolean) {
    this.flag("open", open);
  }

  protected override connect(): void {
    this.upgradeProperty("open");
    this.#controller ??= createMenuController({
      id: this.baseId,
      // Focus follows the highlighted item, so the first takes it as the menu opens.
      highlightOnOpen: "first",
      onOpenChange: (open) => {
        this.flag("open", open);
        this.emit("open-change", open);
      },
    });
    const controller = this.#controller;
    this.onCleanup(controller.subscribe(() => this.update()));
    this.onOutsidePress(
      () => [this],
      (event) => {
        this.#outside = true;
        try {
          controller.interactOutside(event);
        } finally {
          this.#outside = false;
        }
      },
    );
  }

  override attributeChangedCallback(name: string, before: string | null, after: string | null) {
    const controller = this.#controller;
    if (name === "open" && controller !== undefined && controller.isOpen() !== (after !== null))
      controller.setOpen(after !== null);
    super.attributeChangedCallback(name, before, after);
  }

  protected override scan(): void {
    const content = this.partOf("content");
    this.#items = content === null ? [] : this.partsOf("item", content);
    const items: CollectionItem[] = this.#items.map((item, index) => {
      if (!this.#checked.has(item)) this.#checked.set(item, item.hasAttribute("data-checked"));
      return { value: String(index), label: textOf(item), disabled: isMarkedDisabled(item) };
    });
    this.#controller?.setItems(items);
  }

  protected render(): void {
    const c = this.#controller;
    if (c === undefined) return;
    const trigger = this.partOf("trigger");
    const content = this.partOf("content");
    this.patch(this, "root", c.getRootProps());
    this.patch(trigger, "trigger", c.getTriggerProps());
    this.patch(content, "content", c.getContentProps());
    this.#items.forEach((item, index) => {
      const type = TYPES.find((each) => each === item.dataset.type) ?? "item";
      const checked = this.#checked.get(item) ?? false;
      this.patch(
        item,
        "item",
        c.getItemProps(index, {
          type,
          disabled: isMarkedDisabled(item),
          checked,
          onSelect: () => {
            // A radio item is checked by choosing it; the others beside it give way.
            if (type === "radio")
              for (const other of this.#items)
                if (other.dataset.type === "radio" && other.parentElement === item.parentElement)
                  this.#check(other, other === item);
            item.dispatchEvent(
              new CustomEvent("select", {
                detail: item.dataset.value ?? textOf(item),
                bubbles: true,
                composed: true,
              }),
            );
          },
          onCheckedChange: (next) => this.#check(item, next),
        }),
      );
    });
    for (const separator of this.partsOf("separator"))
      this.patch(separator, "separator", c.getSeparatorProps());
    for (const label of this.partsOf("label")) this.patch(label, "label", c.getLabelProps());
  }

  #check(item: HTMLElement, checked: boolean): void {
    if (this.#checked.get(item) === checked) return;
    this.#checked.set(item, checked);
    item.dispatchEvent(
      new CustomEvent("checked-change", { detail: checked, bubbles: true, composed: true }),
    );
  }

  protected override updated(): void {
    const c = this.#controller;
    if (c === undefined) return;
    const open = c.isOpen();
    const was = this.#shown;
    this.#shown = open;
    const content = this.partOf("content");
    // Below its trigger, in the top layer where the browser can.
    this.followLayer(content, open, () => ({ offset: 4 }));
    if (open) {
      if (was === undefined) return;
      // Focus follows the highlight; with none, the content holds it so its keys still work.
      const highlighted = this.#items[c.getState().highlightedIndex];
      const target = highlighted ?? content;
      if (target && this.ownerDocument.activeElement !== target) target.focus();
    } else if (was === true && !this.#outside) {
      const active = this.ownerDocument.activeElement;
      if (active === null || active === this.ownerDocument.body || content?.contains(active))
        this.partOf("trigger")?.focus();
    }
  }

  protected override disconnect(): void {
    this.#shown = undefined;
  }
}

/** Registers `<wui-menu>`; safe to call more than once. */
export function defineMenu(): void {
  define("wui-menu", WuiMenuElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-menu": WuiMenuElement;
  }
}
