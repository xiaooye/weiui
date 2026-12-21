/*
 * A document as plain text: what a screen reader would read, in reading order, as lines. For an
 * accessible summary (the host's `aria-describedby`, a notification), a transcript, a log, or
 * a model's next turn, which reads what the user sees without the markup. Bindings are read and
 * expressions computed against the data, repeats expanded within the same limits as rendering,
 * hidden nodes left out.
 */

import { treeOf } from "./canonical";
import type { Catalog } from "./catalog/catalog";
import { formatDates } from "./dates";
import type { JsonObject, JsonValue } from "./format";
import { expandTree, type Instance } from "./instances";

export interface PlainTextOptions {
  /** The data to read, if not the document's own (the user's changes on top, from a store). */
  readonly data?: JsonObject;
  /** The language to format in; the document's own, else `en`. */
  readonly locale?: string;
  readonly timeZone?: string;
  /** How a loading node reads. @default "Loading…" */
  readonly loadingText?: string;
  /** How an error without text reads. @default "Something went wrong." */
  readonly errorText?: string;
}

/** The props that carry a node's own words, in the order they are read. */
const WORDS = [
  "title",
  "label",
  "heading",
  "description",
  "time",
  "alt",
  "caption",
  "message",
] as const;

function valueText(value: JsonValue | undefined): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "boolean") return value ? "on" : "off";
  if (Array.isArray(value)) {
    const items = value.map(valueText).filter((item) => item !== undefined);
    return items.length > 0 ? items.join(", ") : undefined;
  }
  if (typeof value === "object") return undefined;
  return String(value);
}

/**
 * The text of a document (validated tolerantly), or of a tree, as it shows: one line per block,
 * inline content joined into its line, a control as "label: value", an action in brackets.
 * Empty when nothing shows.
 */
export function toPlainText(
  input: unknown,
  catalog: Catalog,
  options: PlainTextOptions = {},
): string {
  const tree = treeOf(input, catalog);
  if (tree === undefined) return "";
  const expansion = expandTree(tree, catalog, {
    data: options.data ?? tree.data,
    locale: options.locale ?? tree.locale ?? "en",
    ...(options.timeZone === undefined ? {} : { timeZone: options.timeZone }),
  });
  return expansion.root === undefined
    ? ""
    : instanceText(expansion.root, catalog, {
        ...options,
        locale: options.locale ?? tree.locale ?? "en",
      });
}

/** The text of one instance and everything in it, as `toPlainText` reads it. */
export function instanceText(
  instance: Instance,
  catalog: Catalog,
  options: Pick<PlainTextOptions, "loadingText" | "errorText" | "locale"> = {},
): string {
  const lines: string[] = [];
  let line: string[] = [];
  const flush = () => {
    const text = line.join(" ").replace(/\s+/g, " ").trim();
    if (text !== "") lines.push(text);
    line = [];
  };
  // A Field's label names the control in it ("Email: ada@example.com"), as a screen reader does.
  const labelOf = (field: Instance): string | undefined => {
    for (const child of field.children) {
      if (child.node.component === "Field.label" && child.resolved.text !== undefined) {
        return child.resolved.text.trim() || undefined;
      }
    }
    return undefined;
  };
  const visit = (instance: Instance, fieldLabel?: string) => {
    const entry = catalog.components.get(instance.node.component);
    if (instance.node.component === "Field.label" && fieldLabel !== undefined) return;
    const { resolved } = instance;
    // An action that holds text (a Button) reads as one bracketed name; a group of them, as a line.
    const action = entry?.kind === "action" && entry.children === "text";
    const inline = entry?.kind === "inline" || action;
    if (!inline) flush();
    if (resolved.loading) {
      line.push(options.loadingText ?? "Loading…");
      flush();
      return;
    }
    if (resolved.error !== undefined) {
      line.push(
        resolved.error === true ? (options.errorText ?? "Something went wrong.") : resolved.error,
      );
      flush();
      return;
    }
    const words: string[] = [];
    for (const prop of WORDS) {
      const value = resolved.props[prop];
      if (typeof value === "string" && value.trim() !== "" && entry?.props[prop] !== undefined) {
        words.push(value);
      }
    }
    if (entry?.kind === "control" && entry.state !== undefined) {
      const state = resolved.props[entry.state];
      const type = entry.props[entry.state]?.type;
      // A date reads as the person sees it, in the document's language.
      const dated =
        type?.type === "dateOrRange" || (type?.type === "string" && type.format === "date");
      const value =
        (dated ? formatDates(state, options.locale ?? "en") : undefined) ?? valueText(state);
      const name = words.shift() ?? fieldLabel ?? (resolved.text?.trim() || undefined);
      line.push(`${name ?? instance.node.id}: ${value ?? "—"}`);
      line.push(...words);
      // Its options are not read: its value is.
      if (!inline) flush();
      return;
    } else if (action) {
      const name = [...words, resolved.text ?? ""].join(" ").trim();
      if (name !== "") line.push(`[${name}]`);
    } else {
      line.push(...words);
      if (resolved.text !== undefined) line.push(resolved.text);
    }
    if (!action) {
      const label = instance.node.component === "Field" ? labelOf(instance) : undefined;
      for (const child of instance.children) visit(child, label);
      for (const fillers of Object.values(instance.slots))
        for (const child of fillers) visit(child, label);
    }
    if (!inline) flush();
  };
  visit(instance);
  flush();
  return lines.join("\n");
}
