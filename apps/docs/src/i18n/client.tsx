"use client";

import { usePathname } from "next/navigation";
import { createContext, type ReactNode, useContext } from "react";
import { type Locale, localeOfPath, localizePath } from "./config";
import type { ShellMessages } from "./index";
import { shell as en } from "./messages/en/shell";
import { shell as zh } from "./messages/zh/shell";

const LocaleContext = createContext<Locale | undefined>(undefined);

/** Both languages: a page that is not translated speaks English under a Chinese address. */
const SHELL: Readonly<Record<Locale, ShellMessages>> = { en, zh };

/**
 * Sets the language of the site's own components inside it, over the page's: an untranslated page
 * shown in English under a Chinese address wraps its content in one, so the copy buttons and the
 * preview's controls inside the English text speak English too.
 */
export function LocaleScope({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** The language of the page: the nearest `LocaleScope`'s, else the one its address names. */
export function useLocale(): Locale {
  const scoped = useContext(LocaleContext);
  const pathname = usePathname();
  return scoped ?? localeOfPath(pathname ?? "/");
}

/** The site's interface text in the page's language, without the parts only one page shows. */
export function useMessages(): ShellMessages {
  return SHELL[useLocale()];
}

/** Turns a site path (`/docs/tokens`) into the page's language's address for it. */
export function useLocalizedHref(): (href: string) => string {
  const locale = localeOfPath(usePathname() ?? "/");
  return (href) => localizePath(href, locale);
}
