/*
 * The form harness: what a fixture puts around a form control so a scenario can see the value
 * the control gives its form, and reset it, the way a page does — with a submit and a reset
 * button, and a status that reads what was submitted.
 */
import { describe, isModal } from "./a11y";
import type { Driver } from "./driver";
import { expect } from "./scenario";

/** What a fixture contract says when it puts its component in the form harness. */
export const FORM_HARNESS =
  'the form harness: a `form` named "Order" (by `aria-label`) holding the component, then a submit button "Submit" and a reset button "Reset" (`type="reset"`). Submitting is prevented; a status (role "status") named "Form data" (by `aria-label`) reads "Not submitted" until the first submit, then every entry of the form\'s `FormData`, in order, as `name=value` (a file by its file name), joined with ", " — or "Empty" when there is none';

const formData = (t: Driver) => t.getByRole("status", { name: "Form data" });

/** Presses the harness's "Submit" and returns what the form submitted, as its status reads it. */
/**
 * The `named-on-the-component` fixture's control of `role` named `name` (and described by
 * `description`): the ARIA attributes the consumer wrote on the component are the control's, and
 * no other element of the page carries them again (on the elements, the `<wui-x>` around it).
 */
export function expectNamedOnTheComponent(
  t: Driver,
  role: string,
  name: string,
  description?: string,
): Element {
  const control = t.getByRole(role, { name });
  expect.name(control, name);
  if (description !== undefined) expect.description(control, description);
  let carried = 0;
  for (const attribute of ["aria-label", "aria-labelledby", "aria-describedby"]) {
    const value = control.getAttribute(attribute);
    if (value === null) continue;
    carried += 1;
    const again = Array.from(control.ownerDocument.querySelectorAll(`[${attribute}]`)).filter(
      (other) => other !== control && other.getAttribute(attribute) === value,
    );
    expect.that(
      again.length === 0,
      `only the ${role} has ${attribute}="${value}" (also: ${again.map(describe).join(", ")})`,
    );
  }
  expect.that(carried > 0, `the ${role} "${name}" carries the attributes that name it`);
  return control;
}

export async function submitted(t: Driver): Promise<string> {
  await t.click(t.getByRole("button", { name: "Submit" }));
  return (formData(t).textContent ?? "").replace(/\s+/g, " ").trim();
}

/** Presses the harness's "Reset": the form resets its controls. */
export async function resetForm(t: Driver): Promise<void> {
  await t.click(t.getByRole("button", { name: "Reset" }));
}

/**
 * `overlays-not-modal`: while `overlay` is open, the page behind it is usable — it still scrolls
 * (no `overflow: hidden` on the body), and its button "Behind" is not inert.
 */
/**
 * Nothing on the page fails a development check of Core's `inspect` (`@weiui/core/dom`): what it
 * finds is said as `WUI102 Dialog.content`, in page order.
 */
export function expectInspectFindsNothing(t: Driver, when: string): void {
  const found = t.inspect().map((each) => `${each.code} ${each.component}.${each.part}`);
  expect.equal(found.join(", "), "", `what inspect finds ${when}`);
}

export function expectPageUsable(t: Driver, overlay: Element): void {
  expect.that(!isModal(overlay), "the overlay is not modal (no aria-modal)");
  const body = overlay.ownerDocument.body;
  expect.that(body.style.overflow !== "hidden", "the page behind still scrolls");
  const behind = t.getByRole("button", { name: "Behind" });
  expect.that(behind.closest("[inert]") === null, "the page behind is not inert");
}

/**
 * `overlays-not-modal`: focus is on `from` (the overlay's trigger, or what had focus as it opened)
 * when `open` opens the overlay shown as `role`. A press on "Behind" closes it, and focus stays
 * where that press put it: at no point is it taken back to `from` — focus taken back would scroll
 * the page under the pointer between the press and its release. Escape and the overlay's own close
 * still take it back (their scenarios say so).
 */
export async function expectOutsidePressKeepsFocus(
  t: Driver,
  from: Element,
  open: () => Promise<void>,
  role: string,
): Promise<void> {
  await open();
  await t.frame();
  t.getByRole(role);
  let takenBack = 0;
  const count = () => {
    takenBack += 1;
  };
  from.addEventListener("focus", count);
  try {
    const behind = t.getByRole("button", { name: "Behind" });
    await t.click(behind);
    await t.frame();
    expect.text("Behind pressed: 1", true);
    expect.absent(t, role);
    expect.focusedByPress(t, behind, "after the press outside");
    expect.equal(takenBack, 0, "how many times focus was taken back by the press outside");
  } finally {
    from.removeEventListener("focus", count);
  }
}

/**
 * `overlays-interact-outside`: `open` opens the overlay shown as `role`. A press on "Elsewhere"
 * asks its `onInteractOutside` once, and it closes; with "Keep open" checked, the next press is
 * asked too, prevented, and the overlay stays open.
 */
export async function expectInteractOutsideAsked(
  t: Driver,
  open: () => Promise<void>,
  role: string,
): Promise<void> {
  await t.mount("overlays-interact-outside");
  const elsewhere = () => t.getByRole("button", { name: "Elsewhere" });
  await open();
  await t.frame();
  t.getByRole(role);
  await t.click(elsewhere());
  expect.text("Outside presses: 1", true);
  expect.absent(t, role);
  await t.click(t.getByRole("checkbox", { name: "Keep open" }));
  await open();
  await t.frame();
  await t.click(elsewhere());
  expect.text("Outside presses: 2", true);
  t.getByRole(role);
}
