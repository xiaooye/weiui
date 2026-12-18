/*
 * What every group of Vue's fixtures is written with: the fixture contracts' templates, compiled at
 * run time as Vue's full build does for a `template` option, with every component the package
 * exports registered by its name, and the form harness.
 */
import { type Component, defineComponent, h, ref } from "vue";
import * as AI from "../../../ai";
import * as WeiUI from "../../../index";

export const FRUIT = ["Apple", "Banana", "Blueberry", "Cherry", "Durian"];

/** Every component the package and its AI entry export, registered by its name. */
export const components = Object.fromEntries(
  Object.entries({ ...WeiUI, ...AI }).filter(([name]) => /^[A-Z]/.test(name)),
) as Record<string, Component>;

export const fixture = (template: string, setup: () => Record<string, unknown> = () => ({})) =>
  defineComponent({ components, setup, template });

const entryText = (value: FormDataEntryValue) => (typeof value === "string" ? value : value.name);

/**
 * What `form` submits, as a browser builds it: each field's values, and a file input's files as its
 * `files` holds them. A test DOM (jsdom) cannot make a real `FileList`, so a file chosen there is
 * held by the input's `files` alone, out of its own `FormData`: its file entries are read from
 * `files`, as the browser reads them.
 */
function formEntries(form: HTMLFormElement): [string, FormDataEntryValue][] {
  const entries = Array.from(new FormData(form)).filter(([, value]) => typeof value === "string");
  for (const element of Array.from(form.elements)) {
    if (!(element instanceof HTMLInputElement) || element.type !== "file") continue;
    if (element.name === "" || element.disabled) continue;
    for (const file of Array.from(element.files ?? [])) entries.push([element.name, file]);
  }
  return entries;
}

/** The form harness (`FORM_HARNESS` in `@weiui/scenarios`): a form, its buttons, what it submitted. */
const FormHarness = defineComponent({
  setup(_props, { slots }) {
    const data = ref("Not submitted");
    const submit = (event: Event) => {
      event.preventDefault();
      const entries = formEntries(event.currentTarget as HTMLFormElement).map(
        ([name, value]) => `${name}=${entryText(value)}`,
      );
      data.value = entries.length === 0 ? "Empty" : entries.join(", ");
    };
    return () =>
      h("form", { "aria-label": "Order", onSubmit: submit }, [
        slots.default?.(),
        h("button", { type: "submit" }, "Submit"),
        h("button", { type: "reset" }, "Reset"),
        h("p", { role: "status", "aria-label": "Form data" }, data.value),
      ]);
  },
});
components.FormHarness = FormHarness;
