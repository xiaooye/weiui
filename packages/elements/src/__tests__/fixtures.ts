/*
 * Elements' fixtures for the behavior scenarios (`@weiui/scenarios`): for each fixture name, the
 * HTML a consumer writes, the plain documented way, to get what `fixtureContracts` describes —
 * and, where the page itself reacts to an element's events, the few lines of script it adds.
 */
import type { FixtureName } from "@weiui/scenarios";

/**
 * HTML as a server renderer emits it, with no whitespace between tags. Whitespace there means
 * nothing to a page, but the scenarios' text check (`isTextInTree`) reads a whitespace text node
 * as its parent's whole text, so a whitespace node beside a hidden panel would show the panel.
 */
const compact = (html: string) => html.replace(/>\s+</g, "><").trim();

export interface ElementsFixture {
  readonly html: string;
  /** What the page does with the elements' events, once they are in it; returns its undoing. */
  readonly wire?: (container: HTMLElement) => () => void;
}

const accordion = (type: "single" | "multiple") => `
  <wui-accordion type="${type}">
    <wui-accordion-item value="shipping">
      <h3><button type="button" data-part="trigger">Shipping</button></h3>
      <div data-part="content">Ships in two days.</div>
    </wui-accordion-item>
    <wui-accordion-item value="returns">
      <h3><button type="button" data-part="trigger">Returns</button></h3>
      <div data-part="content">Returns are free for 30 days.</div>
    </wui-accordion-item>
    <wui-accordion-item value="warranty" disabled>
      <h3><button type="button" data-part="trigger">Warranty</button></h3>
      <div data-part="content">Two years of cover.</div>
    </wui-accordion-item>
  </wui-accordion>
  <button type="button">After</button>`;

const FRUIT = ["Apple", "Banana", "Blueberry", "Cherry", "Durian"];
const options = FRUIT.map(
  (fruit) =>
    `<div data-part="item" data-value="${fruit.toLowerCase()}"${fruit === "Cherry" ? " disabled" : ""}>${fruit}</div>`,
).join("\n");

const written = {
  accordion: { html: accordion("single") },
  "accordion-multiple": { html: accordion("multiple") },
  checkbox: {
    html: `
      <wui-checkbox><label><input type="checkbox" name="terms"> Accept terms</label></wui-checkbox>
      <wui-checkbox indeterminate><label><input type="checkbox" name="all"> Select all</label></wui-checkbox>
      <wui-checkbox disabled><label><input type="checkbox" name="news"> Subscribe</label></wui-checkbox>`,
  },
  switch: {
    html: `
      <wui-switch><label><input type="checkbox" name="wifi"> Wi-Fi</label></wui-switch>
      <wui-switch><label><input type="checkbox" name="airplane" disabled> Airplane mode</label></wui-switch>`,
  },
  dialog: {
    html: `
      <wui-dialog>
        <button type="button" data-part="trigger">Edit profile</button>
        <div data-part="overlay"></div>
        <dialog data-part="content">
          <h2 data-part="title">Edit profile</h2>
          <p data-part="description">Change your name, then save.</p>
          <label>Name <input class="wui-input" type="text" name="name"></label>
          <button type="button" data-part="close">Cancel</button>
        </dialog>
      </wui-dialog>`,
  },
  popover: {
    html: `
      <wui-popover>
        <button type="button" data-part="trigger">Settings</button>
        <div data-part="content" aria-label="Display settings">
          <label>Width <input class="wui-input" type="text" name="width"></label>
          <button type="button" data-part="close">Done</button>
        </div>
      </wui-popover>
      <button type="button">Elsewhere</button>`,
  },
  menu: {
    html: `
      <wui-menu>
        <button type="button" data-part="trigger">Actions</button>
        <div data-part="content">
          <button type="button" data-part="item">Copy</button>
          <button type="button" data-part="item" disabled>Cut</button>
          <button type="button" data-part="item">Paste</button>
          <button type="button" data-part="item">Delete</button>
          <button type="button" data-part="item">Duplicate</button>
          <div data-part="separator"></div>
          <button type="button" data-part="item" data-type="checkbox">Word wrap</button>
        </div>
      </wui-menu>
      <button type="button">Next</button>
      <p role="status">Last action: none</p>`,
    wire(container) {
      const status = container.querySelector('[role="status"]') as HTMLElement;
      const menu = container.querySelector("wui-menu") as HTMLElement;
      const chosen = (event: Event) => {
        status.textContent = `Last action: ${(event as CustomEvent<string>).detail}`;
      };
      menu.addEventListener("select", chosen);
      return () => menu.removeEventListener("select", chosen);
    },
  },
  select: {
    html: `
      <wui-select name="fruit">
        <button type="button" data-part="trigger" aria-label="Fruit">
          <span data-part="value">Pick a fruit</span>
        </button>
        <div data-part="content">${options}</div>
      </wui-select>
      <button type="button">Elsewhere</button>`,
  },
  combobox: {
    html: `
      <wui-combobox name="fruit">
        <input type="text" data-part="input" aria-label="Fruit">
        <div data-part="content">${options}</div>
      </wui-combobox>
      <button type="button">Elsewhere</button>`,
  },
  tabs: {
    html: `
      <wui-tabs value="profile">
        <div data-part="list" aria-label="Account">
          <button type="button" data-part="trigger" data-value="profile">Profile</button>
          <button type="button" data-part="trigger" data-value="password">Password</button>
          <button type="button" data-part="trigger" data-value="billing" disabled>Billing</button>
          <button type="button" data-part="trigger" data-value="notifications">Notifications</button>
        </div>
        <div data-part="content" data-value="profile">Profile panel</div>
        <div data-part="content" data-value="password">Password panel</div>
        <div data-part="content" data-value="billing">Billing panel</div>
        <div data-part="content" data-value="notifications">Notifications panel</div>
      </wui-tabs>`,
  },
  tooltip: {
    html: `
      <wui-tooltip>
        <button type="button" data-part="trigger">Save</button>
        <span data-part="content">Save changes</span>
      </wui-tooltip>
      <button type="button">Other</button>`,
  },
} satisfies Partial<Record<FixtureName, ElementsFixture>>;

/** The fixtures by name, as mounted. */
export const elementsFixtures = Object.fromEntries(
  Object.entries(written).map(([name, fixture]) => [
    name,
    { ...fixture, html: compact(fixture.html) },
  ]),
) as Record<keyof typeof written, ElementsFixture>;
