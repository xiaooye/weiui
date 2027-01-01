import type { Locale } from "./config";
import type { Messages } from "./index";
import { home as en } from "./messages/en/home";
import { home as zh } from "./messages/zh/home";

export type HomeMessages = Messages["home"];

const DICTIONARIES: Readonly<Record<Locale, HomeMessages>> = { en, zh };

/** The home page's text, which only that page loads (see `useMessages`). */
export function homeMessages(locale: Locale): HomeMessages {
  return DICTIONARIES[locale];
}
