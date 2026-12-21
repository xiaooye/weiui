import { nameOf } from "../a11y";
import type { Driver } from "../driver";
import { resetForm, submitted } from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Spinbutton: https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/
// A one-time code (no APG pattern): a group of one-character fields, filled left to right as a
// code is typed or pasted, Backspace and the arrow keys moving back and forth.

/*
 * The fixtures hold one spin button and one code each: the scenarios below find them by role
 * alone, so that a missing name fails the one scenario that checks it, not every other one.
 */
const spinbutton = (t: Driver) => t.getByRole("spinbutton");
const valueNow = (element: Element) => element.getAttribute("aria-valuenow");

/** Focuses the spin button with Tab. */
async function focusQuantity(t: Driver) {
  await t.mount("input-number");
  await t.tab();
  expect.focused(t, spinbutton(t), "after Tab");
}

/** The spin button reads `value`, as its value and as the text it shows once focus has left. */
function reads(t: Driver, value: number, when: string) {
  expect.equal(valueNow(spinbutton(t)), String(value), `aria-valuenow ${when}`);
}

export const inputNumberScenarios = defineScenarios("InputNumber", [
  {
    id: "named-spinbutton-with-range",
    title:
      "A spin button named by its owner, reading its value and its minimum and maximum, showing the value",
    fixture: "input-number",
    async run(t) {
      await t.mount("input-number");
      const quantity = t.getByRole("spinbutton", { name: "Quantity" });
      expect.equal(valueNow(quantity), "2", "aria-valuenow");
      expect.equal(quantity.getAttribute("aria-valuemin"), "1", "aria-valuemin");
      expect.equal(quantity.getAttribute("aria-valuemax"), "50", "aria-valuemax");
      expect.value(quantity, "2");
    },
  },
  {
    id: "arrows-step",
    title: "ArrowUp and ArrowDown move the value one step, and focus stays on the spin button",
    fixture: "input-number",
    async run(t) {
      await focusQuantity(t);
      await t.press("ArrowUp");
      reads(t, 3, "after ArrowUp");
      expect.value(spinbutton(t), "3");
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      reads(t, 1, "after ArrowDown twice");
      expect.focused(t, spinbutton(t), "after the arrow keys");
    },
  },
  {
    id: "page-keys-step-further",
    title: "PageUp and PageDown move the value ten steps",
    fixture: "input-number",
    async run(t) {
      await focusQuantity(t);
      await t.press("PageUp");
      reads(t, 12, "after PageUp");
      await t.press("PageDown");
      reads(t, 2, "after PageDown");
    },
  },
  {
    id: "home-end-go-to-bounds",
    title: "Home and End set the minimum and the maximum",
    fixture: "input-number",
    async run(t) {
      await focusQuantity(t);
      await t.press("End");
      reads(t, 50, "after End");
      await t.press("Home");
      reads(t, 1, "after Home");
    },
  },
  {
    id: "stays-within-bounds",
    title: "At a bound, the arrow keys and Page keys leave the value there",
    fixture: "input-number",
    async run(t) {
      await focusQuantity(t);
      await t.press("Home");
      await t.press("ArrowDown");
      await t.press("PageDown");
      reads(t, 1, "past the minimum");
      await t.press("End");
      await t.press("ArrowUp");
      await t.press("PageUp");
      reads(t, 50, "past the maximum");
    },
  },
  {
    id: "typed-value",
    title: "A number typed into the spin button becomes its value",
    fixture: "input-number",
    async run(t) {
      await focusQuantity(t);
      await t.press("Backspace");
      await t.type("7");
      reads(t, 7, "after typing 7");
      await t.tab();
      reads(t, 7, "after leaving");
      expect.value(spinbutton(t), "7");
    },
  },
  {
    id: "typed-out-of-range-is-clamped",
    title: "A typed number past the maximum is brought within it, as the field shows once left",
    fixture: "input-number",
    async run(t) {
      await focusQuantity(t);
      await t.press("Backspace");
      await t.type("99");
      await t.tab();
      reads(t, 50, "after typing 99 and leaving");
      expect.value(spinbutton(t), "50");
    },
  },
  {
    id: "step-buttons",
    title:
      "The increment and decrement buttons step the value and are left out of the tab order; each is disabled at its bound",
    fixture: "input-number",
    async run(t) {
      await t.mount("input-number");
      const increment = t.getByRole("button", { name: "Increment" });
      const decrement = t.getByRole("button", { name: "Decrement" });
      await t.click(increment);
      reads(t, 3, "after Increment");
      await t.click(decrement);
      await t.click(decrement);
      reads(t, 1, "after Decrement twice");
      expect.disabled(decrement, true);
      expect.disabled(increment, false);
      expect.that(
        (increment as HTMLElement).tabIndex < 0 && (decrement as HTMLElement).tabIndex < 0,
        "the step buttons are out of the tab order: the arrow keys do what they do",
      );
    },
  },
  {
    id: "form-value",
    title: "The spin button gives its form its value by its name",
    fixture: "input-number",
    async run(t) {
      await focusQuantity(t);
      await t.press("ArrowUp");
      expect.equal(await submitted(t), "quantity=3", "what the form submitted");
    },
  },
  {
    id: "form-reset",
    title: "A form reset puts the spin button back to its first value",
    fixture: "input-number",
    async run(t) {
      await focusQuantity(t);
      await t.press("ArrowUp");
      await t.press("ArrowUp");
      await resetForm(t);
      reads(t, 2, "after the reset");
      expect.value(spinbutton(t), "2");
    },
  },
  {
    id: "disabled-is-inert",
    title:
      "A disabled spin button says so, is left out of the tab order, and its buttons are disabled",
    fixture: "input-number-disabled",
    async run(t) {
      await t.mount("input-number-disabled");
      const guests = spinbutton(t);
      expect.disabled(guests, true);
      expect.disabled(t.getByRole("button", { name: "Increment" }), true);
      expect.disabled(t.getByRole("button", { name: "Decrement" }), true);
      await t.tab();
      expect.equal(t.focused() === guests, false, "Tab focused the disabled spin button");
      await t.click(t.getByRole("button", { name: "Increment" }));
      expect.equal(valueNow(guests), "3", "aria-valuenow after a click on Increment");
    },
  },
  {
    id: "affixes-beside-the-value",
    title:
      "A prefix and a suffix stand on either side of the typed value, between the step buttons, and the spin button still steps",
    fixture: "input-number-affixes",
    async run(t) {
      await t.mount("input-number-affixes");
      const price = t.getByRole("spinbutton", { name: "Price" });
      const decrement = t.getByRole("button", { name: "Decrement" });
      const increment = t.getByRole("button", { name: "Increment" });
      const order = [decrement, textNode(price, "$"), price, textNode(price, "USD"), increment];
      expect.that(
        order.every((node, at) => at === 0 || follows(order[at - 1] as Node, node)),
        "in page order: Decrement, the prefix, the input, the suffix, Increment",
      );
      await t.click(increment);
      expect.equal(valueNow(t.getByRole("spinbutton", { name: "Price" })), "1", "after Increment");
    },
  },
]);

/** Whether `node` comes after `before` in the page. */
const follows = (before: Node, node: Node) =>
  (before.compareDocumentPosition(node) & before.DOCUMENT_POSITION_FOLLOWING) !== 0;

/** The text node reading `text` in the component around `control` (the nearest group of buttons). */
function textNode(control: Element, text: string): Node {
  let box: Element | null = control.parentElement;
  while (box && box.querySelectorAll("button").length < 2) box = box.parentElement;
  const walker = control.ownerDocument.createTreeWalker(box ?? control, 4 /* text */);
  for (let at = walker.nextNode(); at; at = walker.nextNode())
    if ((at.nodeValue ?? "").trim() === text) return at;
  throw new Error(`no text "${text}" around the spin button`);
}

const DIGITS = ["Digit 1", "Digit 2", "Digit 3", "Digit 4", "Digit 5", "Digit 6"];
const digit = (t: Driver, position: number) =>
  t.getByRole("textbox", { name: `Digit ${position}` });
const code = (t: Driver) =>
  t
    .getAllByRole("textbox")
    .filter((field) => /^Digit \d$/.test(nameOf(field)))
    .map((field) => (field as HTMLInputElement).value)
    .join("");

/** Focuses the first slot with Tab. */
async function focusCode(t: Driver) {
  await t.mount("input-otp");
  await t.tab();
  expect.focused(t, digit(t, 1), "after Tab");
}

export const inputOTPScenarios = defineScenarios("InputOTP", [
  {
    id: "named-group-of-slots",
    title:
      "A group named by its owner holding one empty text field per character, named by position",
    fixture: "input-otp",
    async run(t) {
      await t.mount("input-otp");
      const group = t.getByRole("group", { name: "Verification code" });
      const slots = t.getAllByRole("textbox", { within: group });
      expect.names(slots, DIGITS, "the slots");
      for (const slot of slots) expect.value(slot, "");
    },
  },
  {
    id: "typing-advances",
    title: "Each character typed fills the focused slot and moves focus to the next",
    fixture: "input-otp",
    async run(t) {
      await focusCode(t);
      await t.type("1");
      expect.value(digit(t, 1), "1");
      expect.focused(t, digit(t, 2), "after the first character");
      await t.type("23");
      expect.focused(t, digit(t, 4), "after three characters");
      expect.equal(code(t), "123", "the code");
    },
  },
  {
    id: "last-slot-keeps-focus",
    title: "Filling the last slot keeps focus there, the whole code entered",
    fixture: "input-otp",
    async run(t) {
      await focusCode(t);
      await t.type("123456");
      expect.equal(code(t), "123456", "the code");
      expect.focused(t, digit(t, 6), "after the last character");
    },
  },
  {
    id: "rejects-other-characters",
    title: "A character the code does not take (a letter, in a numeric code) fills nothing",
    fixture: "input-otp",
    async run(t) {
      await focusCode(t);
      await t.type("a");
      expect.value(digit(t, 1), "");
      expect.focused(t, digit(t, 1), "after a letter");
    },
  },
  {
    id: "backspace-clears-then-goes-back",
    title:
      "Backspace empties the focused slot; in an empty slot it empties the one before and moves there",
    fixture: "input-otp",
    async run(t) {
      await focusCode(t);
      await t.type("123");
      expect.focused(t, digit(t, 4), "after three characters");
      await t.press("Backspace");
      expect.focused(t, digit(t, 3), "Backspace in the empty fourth slot");
      expect.equal(code(t), "12", "the code after Backspace");
      await t.press("ArrowLeft");
      await t.press("Backspace");
      expect.value(digit(t, 2), "");
      expect.focused(t, digit(t, 2), "Backspace in a filled slot stays there");
    },
  },
  {
    id: "arrows-move-between-slots",
    title: "ArrowLeft and ArrowRight move focus between slots, stopping at the first and the last",
    fixture: "input-otp",
    async run(t) {
      await focusCode(t);
      await t.press("ArrowLeft");
      expect.focused(t, digit(t, 1), "ArrowLeft on the first slot");
      await t.press("ArrowRight");
      await t.press("ArrowRight");
      expect.focused(t, digit(t, 3), "ArrowRight twice");
      await t.press("ArrowLeft");
      expect.focused(t, digit(t, 2), "ArrowLeft");
      for (let count = 0; count < 5; count += 1) await t.press("ArrowRight");
      expect.focused(t, digit(t, 6), "ArrowRight past the last slot");
    },
  },
  {
    id: "paste-fills",
    title:
      "Pasting a code fills the slots from the first, dropping spaces, and moves focus to the slot after it",
    fixture: "input-otp",
    async run(t) {
      await focusCode(t);
      await t.paste("12 3");
      expect.equal(code(t), "123", "the code after the paste");
      expect.focused(t, digit(t, 4), "after the paste");
    },
  },
  {
    id: "form-value",
    title: "The code gives its form its characters by its name",
    fixture: "input-otp",
    async run(t) {
      await focusCode(t);
      await t.type("123456");
      expect.equal(await submitted(t), "code=123456", "what the form submitted");
    },
  },
  {
    id: "form-reset",
    title: "A form reset empties every slot",
    fixture: "input-otp",
    async run(t) {
      await focusCode(t);
      await t.type("123");
      await resetForm(t);
      expect.equal(code(t), "", "the code after the reset");
    },
  },
  {
    id: "disabled-is-inert",
    title:
      "A disabled code's slots say so, keep their characters, and are left out of the tab order",
    fixture: "input-otp-disabled",
    async run(t) {
      await t.mount("input-otp-disabled");
      const slots = t.getAllByRole("textbox");
      expect.equal(slots.length, 4, "the number of slots");
      for (const slot of slots) expect.disabled(slot, true);
      expect.equal(code(t), "12", "the code");
      await t.tab();
      expect.equal(t.focused(), null, "what Tab focused in a page holding only the disabled code");
    },
  },
  {
    id: "a-replaced-handler-is-the-one-called",
    title:
      "An onComplete the page replaces while the code stays mounted is the one a completed code calls; the one it replaced is called no more",
    fixture: "input-otp-replaced-handler",
    async run(t) {
      await t.mount("input-otp-replaced-handler");
      const completed = () =>
        t
          .getAllByRole("listitem", { within: t.getByRole("list", { name: "Completed" }) })
          .map((item) => item.textContent ?? "")
          .join("|");
      await t.tab();
      expect.focused(t, digit(t, 1), "after Tab");
      await t.type("1234");
      expect.equal(completed(), "first: 1234", "what the first handler took");
      await t.click(t.getByRole("button", { name: "Replace handler" }));
      await t.click(digit(t, 4));
      await t.press("Backspace");
      await t.type("5");
      expect.equal(
        completed(),
        "first: 1234|second: 1235",
        "what was completed after the handler was replaced",
      );
    },
  },
]);
