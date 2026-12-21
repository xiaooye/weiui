import { describe as describeElement, isFocusable, nameOf } from "../a11y";
import type { Driver } from "../driver";
import { expectNamedOnTheComponent, resetForm, submitted } from "../harness";
import { defineScenarios, expect } from "../scenario";

// HTML forms and WAI-ARIA 1.2: a label names its control; a description and an error describe it
// (`aria-describedby`); an error marks it `aria-invalid` and is its `aria-errormessage`; a required
// control says so (`required` / `aria-required`). A character count is a polite live region.

const textbox = (t: Driver, name: string) => t.getByRole("textbox", { name });

/** Whether the control says it is required: natively, or by `aria-required`. */
const isRequired = (element: Element) =>
  (element as HTMLInputElement).required === true ||
  element.getAttribute("aria-required") === "true";

/** Whether the control says it is invalid (`aria-invalid` other than `false`). */
const isInvalid = (element: Element) => {
  const value = element.getAttribute("aria-invalid");
  return value !== null && value !== "false";
};

/** The text of the element `aria-errormessage` points at, while it is in the page. */
const errorMessageOf = (element: Element) => {
  const id = element.getAttribute("aria-errormessage");
  const target = id ? element.ownerDocument.getElementById(id) : null;
  return target === null ? null : (target.textContent ?? "").replace(/\s+/g, " ").trim();
};

/**
 * Whether the field around `control` reads in page order: each text of `before`, the control,
 * then each text of `after` (a label and a description before an error, as every runtime writes).
 */
function readsInOrder(control: Element, before: readonly string[], after: readonly string[]) {
  const texts = [...before, ...after];
  let box: Element | null = control.parentElement;
  while (box && !texts.every((text) => (box?.textContent ?? "").includes(text)))
    box = box.parentElement;
  const nodes = new Map<string, Node>();
  const walker = control.ownerDocument.createTreeWalker(box ?? control, 4 /* text */);
  for (let at = walker.nextNode(); at; at = walker.nextNode()) {
    const text = (at.nodeValue ?? "").trim();
    if (texts.includes(text) && !nodes.has(text)) nodes.set(text, at);
  }
  const order = [
    ...before.map((text) => nodes.get(text)),
    control,
    ...after.map((text) => nodes.get(text)),
  ];
  return order.every(
    (node, at) =>
      node !== undefined &&
      (at === 0 ||
        ((order[at - 1] as Node).compareDocumentPosition(node) &
          node.DOCUMENT_POSITION_FOLLOWING) !==
          0),
  );
}

/** Whether Tab can reach `element` from anywhere on the page. */
async function tabReaches(t: Driver, element: Element, stops: number) {
  for (let count = 0; count < stops; count += 1) {
    await t.tab();
    if (t.focused() === element) return true;
  }
  return false;
}

/** The type a text input has: `password` masks what is typed. */
const typeOf = (element: Element) => (element as HTMLInputElement).type;

export const fieldScenarios = defineScenarios("Field", [
  {
    id: "label-names-control",
    title: "Each field's label names its control",
    fixture: "field",
    async run(t) {
      await t.mount("field");
      textbox(t, "Username");
      textbox(t, "Email");
      textbox(t, "Plan");
    },
  },
  {
    id: "label-names-select-trigger",
    title: "A field's label names the select in it, whose trigger is no native form control",
    fixture: "field-composite",
    async run(t) {
      await t.mount("field-composite");
      const role = t.getByRole("combobox", { name: "Role" });
      expect.equal((role.textContent ?? "").trim(), "Pick one…", "what the trigger shows");
      await t.click(role);
      await t.click(t.getByRole("option", { name: "Developer" }));
      expect.equal(
        (t.getByRole("combobox", { name: "Role" }).textContent ?? "").trim(),
        "Developer",
        "what the trigger shows once chosen; its name is still the label",
      );
    },
  },
  {
    id: "label-names-composite-controls",
    title:
      "A field's label names a date picker's button, with what the button shows, and a slider's thumb",
    fixture: "field-composite",
    async run(t) {
      await t.mount("field-composite");
      const due = t.getByRole("button", { name: /^Due date\b/ });
      const shown = (due.textContent ?? "").trim();
      expect.that(
        shown !== "" && nameOf(due).includes(shown),
        `the button's name holds what it shows ("${shown}"); it is "${nameOf(due)}"`,
      );
      t.getByRole("slider", { name: "Volume" });
    },
  },
  {
    id: "label-names-otp-group",
    title: "A field's label names the group of a one-time code's slots, each slot by its place",
    fixture: "field-entry",
    async run(t) {
      await t.mount("field-entry");
      t.getByRole("group", { name: "Verification code" });
      expect.equal(t.getAllByRole("textbox", { name: /^Digit \d$/ }).length, 4, "named slots");
    },
  },
  {
    id: "error-marks-combobox-invalid",
    title:
      "A field's label names the combobox in it, and its error marks the combobox invalid and describes it",
    fixture: "field-entry",
    async run(t) {
      await t.mount("field-entry");
      const city = t.getByRole("combobox", { name: "City" });
      expect.that(isInvalid(city), "the City combobox reads invalid");
      expect.description(city, "Choose a city from the list.");
      expect.equal(errorMessageOf(city), "Choose a city from the list.", "its error message");
      await t.click(city);
      t.getByRole("listbox", { name: "City" });
      t.getByRole("option", { name: "Paris" });
    },
  },
  {
    id: "error-follows-the-parts",
    title:
      "A field written of its parts alone (label, control part, description) shows its error after them, and the error describes the control",
    fixture: "field-control",
    async run(t) {
      await t.mount("field-control");
      const email = textbox(t, "Email");
      expect.that(isInvalid(email), "the Email control reads invalid");
      expect.description(email, "Your work address. Required");
      expect.that(
        readsInOrder(email, ["Email"], ["Your work address.", "Required"]),
        "in page order: the label Email, its control, its description, then the error",
      );
    },
  },
  {
    id: "description-describes-control",
    title: "A field's description is its control's accessible description",
    fixture: "field",
    async run(t) {
      await t.mount("field");
      expect.description(textbox(t, "Username"), "Letters and digits only.");
    },
  },
  {
    id: "required-control-says-so",
    title:
      "The control of a required field says it is required, and the hidden mark adds nothing to its name",
    fixture: "field",
    async run(t) {
      await t.mount("field");
      const username = textbox(t, "Username");
      expect.that(isRequired(username), "the Username control says it is required");
      expect.that(!isRequired(textbox(t, "Email")), "the Email control is not required");
    },
  },
  {
    id: "error-marks-invalid-and-describes",
    title: "A field's error marks its control invalid, describes it, and is its error message",
    fixture: "field",
    async run(t) {
      await t.mount("field");
      const email = textbox(t, "Email");
      expect.that(isInvalid(email), "the Email control reads invalid");
      expect.description(email, "Enter a valid email.");
      expect.equal(errorMessageOf(email), "Enter a valid email.", "the error message of Email");
      expect.that(
        readsInOrder(email, ["Email"], ["Enter a valid email."]),
        "in page order: the label Email, its control, then the error",
      );
      expect.that(!isInvalid(textbox(t, "Username")), "the Username control reads valid");
    },
  },
  {
    id: "error-appears-announced-after-description",
    title:
      "An error that appears is announced at once, and describes the control after its description",
    fixture: "field",
    async run(t) {
      await t.mount("field");
      await t.click(textbox(t, "Username"));
      await t.type("ab");
      await t.click(t.getByRole("button", { name: "Check" }));
      await t.frame();
      const username = textbox(t, "Username");
      expect.that(isInvalid(username), "Username reads invalid after the check");
      expect.description(username, "Letters and digits only. Use at least 3 characters.");
      expect.that(
        t.spoken({ priority: "assertive" }).includes("Use at least 3 characters."),
        `the error was announced assertively; heard ${JSON.stringify(t.spoken())}`,
      );
      expect.that(
        readsInOrder(
          username,
          ["Username"],
          ["Letters and digits only.", "Use at least 3 characters."],
        ),
        "in page order: the label Username, its control, its description, then the error",
      );
    },
  },
  {
    id: "fixed-error-leaves",
    title: "Once the error is gone, the control reads valid and only its description describes it",
    fixture: "field",
    async run(t) {
      await t.mount("field");
      await t.click(textbox(t, "Username"));
      await t.type("ab");
      await t.click(t.getByRole("button", { name: "Check" }));
      await t.click(textbox(t, "Username"));
      await t.type("c");
      await t.click(t.getByRole("button", { name: "Check" }));
      const username = textbox(t, "Username");
      expect.that(!isInvalid(username), "Username reads valid once fixed");
      expect.description(username, "Letters and digits only.");
      expect.text("Use at least 3 characters.", false);
    },
  },
  {
    id: "disabled-field-disables-control",
    title: "A disabled field's control is disabled and left out of the tab order",
    fixture: "field",
    async run(t) {
      await t.mount("field");
      const plan = textbox(t, "Plan");
      expect.disabled(plan, true);
      expect.that(!(await tabReaches(t, plan, 6)), "Tab never reached the disabled Plan control");
    },
  },
]);

/** Focuses the input `name` with a click. */
async function focusInput(t: Driver, name: string) {
  await t.mount("input");
  await t.click(textbox(t, name));
  expect.focused(t, textbox(t, name), `after a click in ${name}`);
}

export const inputScenarios = defineScenarios("Input", [
  {
    id: "clear-shows-with-text",
    title: "A clearable input offers its clear button only while it holds text",
    fixture: "input",
    async run(t) {
      await focusInput(t, "Search");
      expect.absent(t, "button", "Clear input");
      await t.type("cats");
      t.getByRole("button", { name: "Clear input" });
    },
  },
  {
    id: "clear-empties-and-returns-focus",
    title: "The clear button empties the input and puts focus back in it",
    fixture: "input",
    async run(t) {
      await focusInput(t, "Search");
      await t.type("cats");
      await t.click(t.getByRole("button", { name: "Clear input" }));
      expect.value(textbox(t, "Search"), "");
      expect.focused(t, textbox(t, "Search"), "after clearing");
      expect.absent(t, "button", "Clear input");
    },
  },
  {
    id: "reveal-toggle-shows-password",
    title:
      "The password's reveal toggle is a toggle button, not pressed; pressing it shows the text, pressing again masks it, and the text stays",
    fixture: "input",
    async run(t) {
      await focusInput(t, "Password");
      await t.type("s3cret");
      const toggle = t.getByRole("button", { name: "Show password" });
      expect.equal(toggle.getAttribute("aria-pressed"), "false", "aria-pressed of the toggle");
      expect.equal(typeOf(textbox(t, "Password")), "password", "the field's type at first");
      await t.click(toggle);
      expect.equal(toggle.getAttribute("aria-pressed"), "true", "aria-pressed once pressed");
      expect.equal(typeOf(textbox(t, "Password")), "text", "the field's type once revealed");
      expect.value(textbox(t, "Password"), "s3cret");
      await t.click(toggle);
      expect.equal(toggle.getAttribute("aria-pressed"), "false", "aria-pressed pressed again");
      expect.equal(typeOf(textbox(t, "Password")), "password", "the field's type masked again");
      expect.value(textbox(t, "Password"), "s3cret");
    },
  },
  {
    id: "reveal-toggle-keeps-its-name",
    title:
      "The reveal toggle keeps its name as it is pressed: its state, not its label, says whether the password shows",
    fixture: "input",
    async run(t) {
      await t.mount("input");
      const toggle = t.getByRole("button", { name: "Show password" });
      await t.click(toggle);
      expect.name(toggle, "Show password");
    },
  },
  {
    id: "reveal-toggle-by-keyboard",
    title:
      "The reveal toggle is in the tab order after the password, and Space or Enter toggles it",
    fixture: "input",
    async run(t) {
      await focusInput(t, "Password");
      const toggle = t.getByRole("button", { name: "Show password" });
      await t.tab();
      expect.focused(t, toggle, "Tab from the password");
      await t.press(" ");
      expect.equal(typeOf(textbox(t, "Password")), "text", "the field's type after Space");
      await t.press("Enter");
      expect.equal(typeOf(textbox(t, "Password")), "password", "the field's type after Enter");
    },
  },
  {
    id: "count-reads-and-announces",
    title:
      "The character count reads the length against the limit, and says it politely as it changes",
    fixture: "input",
    async run(t) {
      await focusInput(t, "Headline");
      expect.text("0 / 20", true);
      await t.type("Hi");
      await t.frame();
      expect.text("2 / 20", true);
      expect.that(
        t.spoken({ priority: "polite" }).includes("2 / 20"),
        `the count was said politely; heard ${JSON.stringify(t.spoken())}`,
      );
    },
  },
  {
    id: "typing-stops-at-limit",
    title: "Typing stops at the limit, and the count reads it reached",
    fixture: "input",
    async run(t) {
      await focusInput(t, "Headline");
      await t.type("abcdefghijklmnopqrstuvw");
      expect.value(textbox(t, "Headline"), "abcdefghijklmnopqrst");
      expect.text("20 / 20", true);
    },
  },
  {
    id: "read-only-keeps-value",
    title: "A read-only input keeps its value as keys are typed, and offers no clear button",
    fixture: "input",
    async run(t) {
      await focusInput(t, "Account");
      await t.type("x");
      await t.press("Backspace");
      expect.value(textbox(t, "Account"), "ada-42");
      expect.absent(t, "button", "Clear input");
    },
  },
  {
    id: "native-attributes-reach-the-input",
    title:
      "An input written with the plain HTML maxlength and readonly has them on its input element, and keeps them",
    fixture: "text-native-attributes",
    async run(t) {
      await t.mount("text-native-attributes");
      const zip = textbox(t, "Zip");
      expect.equal(zip.getAttribute("maxlength"), "5", "the maxlength of Zip");
      expect.that(zip.hasAttribute("readonly"), "Zip is read-only");
      await t.click(zip);
      await t.type("x");
      expect.value(zip, "12345");
    },
  },
  {
    id: "disabled-is-inert",
    title: "A disabled input says so and is left out of the tab order",
    fixture: "input",
    async run(t) {
      await t.mount("input");
      const coupon = textbox(t, "Coupon");
      expect.disabled(coupon, true);
      expect.that(!(await tabReaches(t, coupon, 9)), "Tab never reached the disabled Coupon");
    },
  },
  {
    id: "form-value",
    title: "Each input gives its form its text by its name; a disabled one gives nothing",
    fixture: "input",
    async run(t) {
      await focusInput(t, "Search");
      await t.type("cats");
      await t.click(textbox(t, "Password"));
      await t.type("pw");
      await t.click(textbox(t, "Headline"));
      await t.type("Hi");
      expect.equal(
        await submitted(t),
        "q=cats, password=pw, headline=Hi, account=ada-42",
        "what the form submitted",
      );
    },
  },
  {
    id: "form-reset",
    title: "A form reset empties the inputs, hides the clear button and resets the count",
    fixture: "input",
    async run(t) {
      await focusInput(t, "Search");
      await t.type("cats");
      await t.click(textbox(t, "Headline"));
      await t.type("Hi");
      await resetForm(t);
      expect.value(textbox(t, "Search"), "");
      expect.value(textbox(t, "Headline"), "");
      expect.value(textbox(t, "Account"), "ada-42");
      expect.absent(t, "button", "Clear input");
      expect.text("0 / 20", true);
    },
  },
  {
    id: "affixes-in-the-group",
    title:
      "A prefix and a suffix are read on either side of the input, inside the input's group, and are not part of its name",
    fixture: "input-affixes",
    async run(t) {
      await t.mount("input-affixes");
      const price = textbox(t, "Price");
      // The blueprint renders them in the group (Core's `data-part="group"`), beside the input:
      // decorations of the control, not its label.
      expect.name(price, "Price");
      const group = price.closest('[data-part="group"]');
      expect.that(group !== null && price.parentElement === group, "the input is in its group");
      const prefix = textIn(group, "$");
      const suffix = textIn(group, "USD");
      expect.that(prefix !== null, 'the prefix "$" is in the input\'s group');
      expect.that(suffix !== null, 'the suffix "USD" is in the input\'s group');
      expect.text("$", true);
      expect.text("USD", true);
      const order = [prefix as Node, price, suffix as Node];
      expect.that(
        order.every(
          (node, at) =>
            at === 0 ||
            ((order[at - 1] as Node).compareDocumentPosition(node) &
              node.DOCUMENT_POSITION_FOLLOWING) !==
              0,
        ),
        "in page order: the prefix, the input, the suffix",
      );
    },
  },
  {
    id: "named-on-the-component",
    title:
      "Named and described by the aria attributes written on the component: the input has them, and nothing around it has them again",
    fixture: "named-on-the-component",
    async run(t) {
      await t.mount("named-on-the-component");
      expectNamedOnTheComponent(t, "textbox", "Email");
      expectNamedOnTheComponent(t, "textbox", "Home city", "As on your passport.");
    },
  },
]);

/** The text node reading `text` inside `box`, if any. */
function textIn(box: Element | null, text: string): Node | null {
  if (box === null) return null;
  const walker = box.ownerDocument.createTreeWalker(box, 4 /* text */);
  for (let at = walker.nextNode(); at; at = walker.nextNode())
    if ((at.nodeValue ?? "").trim() === text) return at;
  return null;
}

/** Focuses the textarea `name` with a click. */
async function focusTextarea(t: Driver, name: string) {
  await t.mount("textarea");
  await t.click(textbox(t, name));
  expect.focused(t, textbox(t, name), `after a click in ${name}`);
}

export const textareaScenarios = defineScenarios("Textarea", [
  {
    id: "enter-adds-line",
    title: "Enter adds a line to the text, and does not submit the form",
    fixture: "textarea",
    async run(t) {
      await focusTextarea(t, "Comment");
      await t.type("a");
      await t.press("Enter");
      await t.type("b");
      expect.value(textbox(t, "Comment"), "a\nb");
      expect.focused(t, textbox(t, "Comment"), "after Enter");
      expect.text("Not submitted", true);
    },
  },
  {
    id: "count-reads-and-announces",
    title:
      "The character count reads the length against the limit, and says it politely as it changes",
    fixture: "textarea",
    async run(t) {
      await focusTextarea(t, "Comment");
      expect.text("0 / 140", true);
      await t.type("Nice");
      await t.frame();
      expect.text("4 / 140", true);
      expect.that(
        t.spoken({ priority: "polite" }).includes("4 / 140"),
        `the count was said politely; heard ${JSON.stringify(t.spoken())}`,
      );
    },
  },
  {
    id: "typing-stops-at-limit",
    title: "Typing stops at the limit, and the count reads it reached",
    fixture: "textarea",
    async run(t) {
      await focusTextarea(t, "Comment");
      await t.paste("x".repeat(150));
      expect.value(textbox(t, "Comment"), "x".repeat(140));
      expect.text("140 / 140", true);
      await t.type("y");
      expect.value(textbox(t, "Comment"), "x".repeat(140));
    },
  },
  {
    id: "read-only-keeps-value",
    title: "A read-only textarea keeps its value as keys are typed",
    fixture: "textarea",
    async run(t) {
      await focusTextarea(t, "Notes");
      await t.type("x");
      await t.press("Enter");
      await t.press("Backspace");
      expect.value(textbox(t, "Notes"), "Fixed");
    },
  },
  {
    id: "native-attributes-reach-the-textarea",
    title: "A textarea written with the plain HTML maxlength has it on its textarea element",
    fixture: "text-native-attributes",
    async run(t) {
      await t.mount("text-native-attributes");
      expect.equal(textbox(t, "Bio").getAttribute("maxlength"), "40", "the maxlength of Bio");
    },
  },
  {
    id: "disabled-is-inert",
    title: "A disabled textarea says so and is left out of the tab order",
    fixture: "textarea",
    async run(t) {
      await t.mount("textarea");
      const archive = textbox(t, "Archive");
      expect.disabled(archive, true);
      expect.that(!(await tabReaches(t, archive, 6)), "Tab never reached the disabled Archive");
      expect.that(isFocusable(archive) === false, `${describeElement(archive)} can take focus`);
    },
  },
  {
    id: "form-value",
    title: "Each textarea gives its form its text by its name; a disabled one gives nothing",
    fixture: "textarea",
    async run(t) {
      await focusTextarea(t, "Comment");
      await t.type("Nice");
      expect.equal(await submitted(t), "comment=Nice, notes=Fixed", "what the form submitted");
    },
  },
  {
    id: "form-reset",
    title: "A form reset empties the textarea and resets its count",
    fixture: "textarea",
    async run(t) {
      await focusTextarea(t, "Comment");
      await t.type("Nice");
      await resetForm(t);
      expect.value(textbox(t, "Comment"), "");
      expect.value(textbox(t, "Notes"), "Fixed");
      expect.text("0 / 140", true);
    },
  },
  {
    id: "named-on-the-component",
    title:
      "Named by an aria-label written on the component: the textarea has it, and nothing around it has it again",
    fixture: "named-on-the-component",
    async run(t) {
      await t.mount("named-on-the-component");
      expectNamedOnTheComponent(t, "textbox", "Bio");
    },
  },
]);
