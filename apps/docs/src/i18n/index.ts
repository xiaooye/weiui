import { DEFAULT_LOCALE, type Locale } from "./config";
import { en } from "./messages/en";
import { zh } from "./messages/zh";

/** A dictionary's shape with every leaf a string: what each language must provide, key for key. */
type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };

/** The site's interface text. English defines the keys; a dictionary that lacks or adds one does not compile. */
export type Messages = Shape<typeof en>;

const DICTIONARIES: Readonly<Record<Locale, Messages>> = { en, zh };

export function messagesOf(locale: Locale): Messages {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}

/** Fills `{name}` places in a message. A place with no value is a bug in the caller: it throws. */
export function format(message: string, values: Readonly<Record<string, string | number>>): string {
  return message.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`"${message}": no value for {${name}}`);
    return String(value);
  });
}

/** The label a page has in the navigation of a language, if the navigation lists it. */
export function navLabel(messages: Messages, href: string): string | undefined {
  return (messages.nav as Readonly<Record<string, string>>)[href];
}

/** Names joined as a sentence lists them: `a, b and c`. */
export function joinList(messages: Messages, names: readonly string[]): string {
  const last = names.at(-1);
  if (last === undefined) return messages.list.none;
  if (names.length === 1) return last;
  return `${names.slice(0, -1).join(messages.list.separator)}${messages.list.last}${last}`;
}

/** Every leaf key of a dictionary, dotted: what the parity test and the key count read. */
export function messageKeys(messages: object, prefix = ""): string[] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === "string"
      ? [`${prefix}${key}`]
      : messageKeys(value as object, `${prefix}${key}.`),
  );
}
