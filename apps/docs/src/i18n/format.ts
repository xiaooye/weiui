import type { Messages } from "./index";

/** Fills `{name}` places in a message. A place with no value is a bug in the caller: it throws. */
export function format(message: string, values: Readonly<Record<string, string | number>>): string {
  return message.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`"${message}": no value for {${name}}`);
    return String(value);
  });
}

/** The label a page has in the navigation of a language, if the navigation lists it. */
export function navLabel(messages: Pick<Messages, "nav">, href: string): string | undefined {
  return (messages.nav as Readonly<Record<string, string>>)[href];
}

/** Names joined as a sentence lists them: `a, b and c`. */
export function joinList(messages: Pick<Messages, "list">, names: readonly string[]): string {
  const last = names.at(-1);
  if (last === undefined) return messages.list.none;
  if (names.length === 1) return last;
  return `${names.slice(0, -1).join(messages.list.separator)}${messages.list.last}${last}`;
}
