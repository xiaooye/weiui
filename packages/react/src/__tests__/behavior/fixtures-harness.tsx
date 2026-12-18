/*
 * The form harness of the behavior scenarios (`FORM_HARNESS` in `@weiui/scenarios`): a form
 * around the component, a submit and a reset button, and a status that reads what was submitted.
 */
import { type FormEvent, type ReactNode, useState } from "react";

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

export function FormHarness({ children }: { children: ReactNode }) {
  const [data, setData] = useState("Not submitted");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const entries = formEntries(event.currentTarget).map(
      ([name, value]) => `${name}=${entryText(value)}`,
    );
    setData(entries.length === 0 ? "Empty" : entries.join(", "));
  };
  return (
    <form aria-label="Order" onSubmit={submit}>
      {children}
      <button type="submit">Submit</button>
      <button type="reset">Reset</button>
      <p role="status" aria-label="Form data">
        {data}
      </p>
    </form>
  );
}
