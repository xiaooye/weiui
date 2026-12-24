import { DEFAULT_LOCALE, type Locale } from "./config";
import { en } from "./messages/en";
import { zh } from "./messages/zh";

/** A dictionary's shape with every leaf a string: what each language must provide, key for key. */
type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };

/** The site's interface text. English defines the keys; a dictionary that lacks or adds one does not compile. */
export type Messages = Shape<typeof en>;

/** What every page loads in the browser: the rest is in `composer.ts`, `home.ts`, `themes.ts`. */
export type ShellMessages = Omit<Messages, "composer" | "home" | "themes">;

const DICTIONARIES: Readonly<Record<Locale, Messages>> = { en, zh };

/** Every message of a language. For the server: it brings both dictionaries whole. */
export function messagesOf(locale: Locale): Messages {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}

/** Every leaf key of a dictionary, dotted: what the parity test and the key count read. */
export function messageKeys(messages: object, prefix = ""): string[] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === "string"
      ? [`${prefix}${key}`]
      : messageKeys(value as object, `${prefix}${key}.`),
  );
}
