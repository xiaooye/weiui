/*
 * The form harness: what a fixture puts around a form control so a scenario can see the value
 * the control gives its form, and reset it, the way a page does — with a submit and a reset
 * button, and a status that reads what was submitted.
 */
import type { Driver } from "./driver";

/** What a fixture contract says when it puts its component in the form harness. */
export const FORM_HARNESS =
  'the form harness: a `form` named "Order" (by `aria-label`) holding the component, then a submit button "Submit" and a reset button "Reset" (`type="reset"`). Submitting is prevented; a status (role "status") named "Form data" (by `aria-label`) reads "Not submitted" until the first submit, then every entry of the form\'s `FormData`, in order, as `name=value` (a file by its file name), joined with ", " — or "Empty" when there is none';

const formData = (t: Driver) => t.getByRole("status", { name: "Form data" });

/** Presses the harness's "Submit" and returns what the form submitted, as its status reads it. */
export async function submitted(t: Driver): Promise<string> {
  await t.click(t.getByRole("button", { name: "Submit" }));
  return (formData(t).textContent ?? "").replace(/\s+/g, " ").trim();
}

/** Presses the harness's "Reset": the form resets its controls. */
export async function resetForm(t: Driver): Promise<void> {
  await t.click(t.getByRole("button", { name: "Reset" }));
}
