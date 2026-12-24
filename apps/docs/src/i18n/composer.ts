import type { Locale } from "./config";
import type { Messages } from "./index";
import { composer as en } from "./messages/en/composer";
import { composer as zh } from "./messages/zh/composer";

export type ComposerMessages = Messages["composer"];

const DICTIONARIES: Readonly<Record<Locale, ComposerMessages>> = { en, zh };

/** The Composer's and the Playground's text, which only their pages load (see `useMessages`). */
export function composerMessages(locale: Locale): ComposerMessages {
  return DICTIONARIES[locale];
}
