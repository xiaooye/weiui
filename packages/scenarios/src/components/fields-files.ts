import { ancestorWithRole, roleOf } from "../a11y";
import type { Driver } from "../driver";
import { expectNamedOnTheComponent, resetForm, submitted } from "../harness";
import { defineScenarios, expect } from "../scenario";

// A drop zone is a button (WAI-ARIA APG, Button) that opens the file chooser and takes dropped
// files; what it turns away is said in a live region. A button's content is presentational, so
// the files' own buttons sit beside it, not inside it.

const file = (name: string, type: string, size = 64) =>
  new globalThis.File([new Uint8Array(size)], name, { type });
const PHOTO = file("photo.png", "image/png");
const SCAN = file("scan.pdf", "application/pdf");
const MEMO = file("memo.txt", "text/plain");
const HUGE = file("huge.png", "image/png", 2 * 1024 * 1024);

/** Named by its label, and by its hint where it has one. */
const zone = (t: Driver) => t.getByRole("button", { name: /^Attachments\b/ });
const removeButton = (t: Driver, name: string) => t.getByRole("button", { name: `Remove ${name}` });
const heard = (t: Driver, part: string) => t.spoken().some((text) => text.includes(part));

/** Chooses `files` through the drop zone's file chooser, opened with a click. */
async function choose(t: Driver, files: readonly File[]) {
  await t.chooseFiles(files, () => t.click(zone(t)));
}

export const fileUploadScenarios = defineScenarios("FileUpload", [
  {
    id: "drop-zone-is-a-button",
    title:
      "The drop zone is a button named by its label and its hint, in the tab order, with no files listed",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await t.tab();
      expect.focused(t, zone(t), "after Tab");
      expect.equal(t.getAllByRole("button", { name: /^Remove / }).length, 0, "remove buttons");
    },
  },
  {
    id: "click-chooses-files",
    title:
      "A click on the drop zone opens the file chooser; the files chosen are listed, each with its remove button",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await choose(t, [PHOTO, SCAN]);
      expect.text("photo.png", true);
      expect.text("scan.pdf", true);
      removeButton(t, "photo.png");
      removeButton(t, "scan.pdf");
    },
  },
  {
    id: "enter-and-space-open-chooser",
    title: "Enter or Space on the focused drop zone opens the file chooser, and focus stays on it",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await t.tab();
      await t.chooseFiles([PHOTO], () => t.press("Enter"));
      expect.text("photo.png", true);
      expect.focused(t, zone(t), "after choosing with Enter");
      await t.chooseFiles([SCAN], () => t.press(" "));
      expect.text("scan.pdf", true);
    },
  },
  {
    id: "drop-adds-files",
    title: "Files dropped on the drop zone are listed",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await t.drop(zone(t), [PHOTO]);
      expect.text("photo.png", true);
      removeButton(t, "photo.png");
    },
  },
  {
    id: "wrong-type-turned-away-and-said",
    title: "A file of a type not accepted is not listed, and why is said in a live region",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await t.drop(zone(t), [MEMO, PHOTO]);
      await t.frame();
      expect.absent(t, "button", "Remove memo.txt");
      removeButton(t, "photo.png");
      expect.that(
        heard(t, "memo.txt"),
        `memo.txt's rejection was said; heard ${JSON.stringify(t.spoken())}`,
      );
    },
  },
  {
    id: "too-large-turned-away-and-said",
    title: "A file larger than the limit is not listed, and why is said in a live region",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await t.drop(zone(t), [HUGE]);
      await t.frame();
      expect.absent(t, "button", "Remove huge.png");
      expect.that(
        heard(t, "huge.png"),
        `huge.png's rejection was said; heard ${JSON.stringify(t.spoken())}`,
      );
    },
  },
  {
    id: "too-many-turned-away-and-said",
    title: "Files past the most allowed are not listed, and why is said in a live region",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await t.drop(zone(t), [PHOTO, SCAN, file("third.png", "image/png")]);
      await t.frame();
      removeButton(t, "photo.png");
      removeButton(t, "scan.pdf");
      expect.absent(t, "button", "Remove third.png");
      expect.that(
        heard(t, "third.png"),
        `third.png's rejection was said; heard ${JSON.stringify(t.spoken())}`,
      );
    },
  },
  {
    id: "remove-takes-file-away",
    title: "A file's remove button takes it off the list, keeping the others",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await t.drop(zone(t), [PHOTO, SCAN]);
      await t.click(removeButton(t, "photo.png"));
      expect.absent(t, "button", "Remove photo.png");
      expect.text("photo.png", false);
      removeButton(t, "scan.pdf");
    },
  },
  {
    id: "remove-keeps-focus-in-place",
    title:
      "Removing a file by keyboard moves focus to the next file's remove button, and to the drop zone when none is left",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await t.drop(zone(t), [PHOTO, SCAN]);
      await t.tab();
      await t.tab();
      expect.focused(t, removeButton(t, "photo.png"), "Tab from the drop zone");
      await t.press("Enter");
      expect.focused(t, removeButton(t, "scan.pdf"), "after removing photo.png");
      await t.press("Enter");
      expect.focused(t, zone(t), "after removing the last file");
    },
  },
  {
    id: "remove-buttons-beside-drop-zone",
    title:
      "The files' remove buttons are not inside the drop zone button, whose content assistive technology reads as plain text",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await t.drop(zone(t), [PHOTO]);
      const remove = removeButton(t, "photo.png");
      const host = ancestorWithRole(remove, "button");
      expect.that(
        host === null,
        `the remove button sits inside ${host === null ? "nothing" : roleOf(host)} "Attachments"`,
      );
    },
  },
  {
    id: "form-value",
    title: "The chosen files are given to the form by its name",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await choose(t, [PHOTO]);
      expect.equal(await submitted(t), "attachments=photo.png", "what the form submitted");
    },
  },
  {
    id: "form-reset",
    title: "A form reset empties the list of files",
    fixture: "file-upload",
    async run(t) {
      await t.mount("file-upload");
      await choose(t, [PHOTO]);
      await resetForm(t);
      expect.absent(t, "button", "Remove photo.png");
      expect.text("photo.png", false);
    },
  },
  {
    id: "disabled-is-inert",
    title:
      "A disabled drop zone says so, is left out of the tab order, opens no chooser and takes no dropped file",
    fixture: "file-upload-disabled",
    async run(t) {
      await t.mount("file-upload-disabled");
      expect.disabled(zone(t), true);
      await t.tab();
      expect.equal(t.focused() === zone(t), false, "Tab focused the disabled drop zone");
      let opened = true;
      try {
        await t.chooseFiles([PHOTO], () => t.click(zone(t)));
      } catch {
        opened = false;
      }
      expect.that(!opened, "a click on the disabled drop zone opened the file chooser");
      await t.drop(zone(t), [SCAN]);
      expect.text("scan.pdf", false);
    },
  },
  {
    id: "named-on-the-component",
    title:
      "Named by an aria-label written on the component: its drop zone (the button) has it, and nothing around it has it again",
    fixture: "named-on-a-composite",
    async run(t) {
      await t.mount("named-on-a-composite");
      expectNamedOnTheComponent(t, "button", "Receipts");
    },
  },
]);

const RESULT = (t: Driver) =>
  (t.getByRole("status", { name: "Result" }).textContent ?? "").replace(/\s+/g, " ").trim();
const field = (t: Driver, name: string) => t.getByRole("textbox", { name });
const isInvalid = (element: Element) => {
  const value = element.getAttribute("aria-invalid");
  return value !== null && value !== "false";
};
const signUp = (t: Driver) => t.getByRole("button", { name: "Sign up" });

/** Types "nope" into Email and submits the empty Name with it: two problems. */
async function failSubmit(t: Driver) {
  await t.mount("form-validation");
  await t.click(field(t, "Email"));
  await t.type("nope");
  await t.click(signUp(t));
}

export const formValidationScenarios = defineScenarios("FormValidation", [
  {
    id: "quiet-while-filling",
    title:
      "Nothing is said while the form is first filled in: a field left invalid reads valid until a submit",
    fixture: "form-validation",
    async run(t) {
      await t.mount("form-validation");
      await t.click(field(t, "Email"));
      await t.type("nope");
      await t.tab();
      expect.that(!isInvalid(field(t, "Email")), "Email reads valid before a submit");
      expect.description(field(t, "Email"), "");
      expect.absent(t, "group");
      expect.equal(t.spoken({ priority: "assertive" }).length, 0, "assertive announcements");
    },
  },
  {
    id: "submit-marks-invalid-fields",
    title:
      "A failed submit marks each invalid field invalid, described by its error, and sends nothing",
    fixture: "form-validation",
    async run(t) {
      await failSubmit(t);
      expect.that(isInvalid(field(t, "Name")), "Name reads invalid");
      expect.description(field(t, "Name"), "Fill in this field.");
      expect.that(isInvalid(field(t, "Email")), "Email reads invalid");
      expect.description(field(t, "Email"), "Enter an email address.");
      expect.equal(RESULT(t), "Not sent", "the result");
    },
  },
  {
    id: "submit-focuses-first-invalid",
    title: "A failed submit moves focus to the first invalid field",
    fixture: "form-validation",
    async run(t) {
      await failSubmit(t);
      expect.focused(t, field(t, "Name"), "after the failed submit");
    },
  },
  {
    id: "submit-announces-count-politely",
    title:
      "A failed submit says politely, once, how many problems there are; the fields' errors are not alerts",
    fixture: "form-validation",
    async run(t) {
      await failSubmit(t);
      await t.frame();
      const said = t.spoken();
      expect.equal(
        said.filter((text) => text.includes("There are 2 problems")).length,
        1,
        `times "There are 2 problems" was said, in ${JSON.stringify(said)}`,
      );
      expect.equal(
        t.spoken({ priority: "assertive" }).length,
        0,
        `assertive announcements, in ${JSON.stringify(said)}`,
      );
    },
  },
  {
    id: "summary-links-to-fields",
    title:
      "A failed submit shows a summary, a group named by the count, with a link per error that moves focus to its field",
    fixture: "form-validation",
    async run(t) {
      await failSubmit(t);
      const summary = t.getByRole("group", { name: "There are 2 problems" });
      expect.names(
        t.getAllByRole("link", { within: summary }),
        ["Fill in this field.", "Enter an email address."],
        "the summary's links",
      );
      await t.click(t.getByRole("link", { name: "Enter an email address." }));
      expect.focused(t, field(t, "Email"), "after following the Email error's link");
    },
  },
  {
    id: "fixing-clears-error-as-typed",
    title: "Once a submit failed, a field's error leaves as soon as what is typed fixes it",
    fixture: "form-validation",
    async run(t) {
      await failSubmit(t);
      await t.type("Ada");
      expect.that(!isInvalid(field(t, "Name")), "Name reads valid once filled in");
      expect.description(field(t, "Name"), "");
      expect.that(isInvalid(field(t, "Email")), "Email still reads invalid");
    },
  },
  {
    id: "valid-submit-sends",
    title: "A submit that passes sends the values, and no field reads invalid",
    fixture: "form-validation",
    async run(t) {
      await t.mount("form-validation");
      await t.click(field(t, "Name"));
      await t.type("Ada");
      await t.click(field(t, "Email"));
      await t.type("ada@example.com");
      await t.click(signUp(t));
      expect.equal(RESULT(t), "Sent: name=Ada, email=ada@example.com", "the result");
      expect.that(!isInvalid(field(t, "Name")), "Name reads valid");
      expect.that(!isInvalid(field(t, "Email")), "Email reads valid");
      expect.absent(t, "group");
    },
  },
  {
    id: "enter-in-field-submits",
    title:
      "Enter in a field submits the form: checked as by the submit button, then sent once it passes",
    fixture: "form-validation",
    async run(t) {
      await t.mount("form-validation");
      await t.click(field(t, "Email"));
      await t.type("nope");
      await t.press("Enter");
      expect.that(isInvalid(field(t, "Name")), "Name reads invalid after Enter");
      expect.that(isInvalid(field(t, "Email")), "Email reads invalid after Enter");
      expect.focused(t, field(t, "Name"), "after Enter submitted the invalid form");
      await t.type("Ada");
      await t.click(field(t, "Email"));
      for (let count = 0; count < "nope".length; count += 1) await t.press("Backspace");
      await t.type("ada@example.com");
      await t.press("Enter");
      expect.equal(RESULT(t), "Sent: name=Ada, email=ada@example.com", "the result");
    },
  },
  {
    id: "reset-clears-errors",
    title: "A form reset clears every error and the summary",
    fixture: "form-validation",
    async run(t) {
      await failSubmit(t);
      await t.click(t.getByRole("button", { name: "Clear" }));
      expect.that(!isInvalid(field(t, "Name")), "Name reads valid after the reset");
      expect.that(!isInvalid(field(t, "Email")), "Email reads valid after the reset");
      expect.value(field(t, "Email"), "");
      expect.absent(t, "group");
    },
  },
]);
