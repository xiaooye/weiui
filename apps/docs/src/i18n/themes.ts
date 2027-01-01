import type { Locale } from "./config";
import type { Messages } from "./index";
import { themes as en } from "./messages/en/themes";
import { themes as zh } from "./messages/zh/themes";

export type ThemesMessages = Messages["themes"];

const DICTIONARIES: Readonly<Record<Locale, ThemesMessages>> = { en, zh };

/** The theme builder's text, which only its page loads (see `useMessages`). */
export function themesMessages(locale: Locale): ThemesMessages {
  return DICTIONARIES[locale];
}
